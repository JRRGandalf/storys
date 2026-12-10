-- =====================================================================
-- Rotem's Posts — database setup
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run more than once.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null,
  avatar_path  text,
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now()
);
create unique index if not exists profiles_username_lower_idx
  on public.profiles (lower(username));

create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('post', 'story')),
  image_path  text not null,
  thumb_path  text not null,
  caption     text check (char_length(caption) <= 2000),
  location    text check (char_length(location) <= 120),
  taken_at    date,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz  -- null = permanent post, set = story
);
create index if not exists posts_feed_idx on public.posts (kind, created_at desc);
create index if not exists posts_user_idx on public.posts (user_id, created_at desc);

create table if not exists public.invites (
  token       text primary key,             -- 8 chars, e.g. K7M29QXA
  created_by  uuid references public.profiles (id) on delete set null,
  make_admin  boolean not null default false,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '7 days',
  used_by     uuid references public.profiles (id) on delete set null,
  used_at     timestamptz
);

-- Stories always expire 24h after creation (set by the database, not the phone).
create or replace function public.set_story_expiry()
returns trigger language plpgsql as $$
begin
  if new.kind = 'story' then
    new.expires_at := now() + interval '24 hours';
  else
    new.expires_at := null;
  end if;
  return new;
end $$;

drop trigger if exists posts_set_expiry on public.posts;
create trigger posts_set_expiry before insert on public.posts
  for each row execute function public.set_story_expiry();

-- ---------- Helper ----------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------- Row-level security ---------------------------------------

alter table public.profiles enable row level security;
alter table public.posts    enable row level security;
alter table public.invites  enable row level security;

-- Profiles: every member sees every profile; you may change only your own avatar.
drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles update" on public.profiles;
create policy "profiles read"   on public.profiles for select to authenticated using (true);
create policy "profiles update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant  update (avatar_path) on public.profiles to authenticated;

-- Posts: members see everything that hasn't expired; you add/delete your own
-- (admin can delete anything).
drop policy if exists "posts read"   on public.posts;
drop policy if exists "posts insert" on public.posts;
drop policy if exists "posts delete" on public.posts;
create policy "posts read" on public.posts for select to authenticated
  using (expires_at is null or expires_at > now());
create policy "posts insert" on public.posts for insert to authenticated
  with check (user_id = auth.uid());
create policy "posts delete" on public.posts for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Invites: only the admin can create and list them.
drop policy if exists "invites admin read"   on public.invites;
drop policy if exists "invites admin insert" on public.invites;
create policy "invites admin read" on public.invites for select to authenticated
  using (public.is_admin());
create policy "invites admin insert" on public.invites for insert to authenticated
  with check (public.is_admin() and created_by = auth.uid() and make_admin = false);

-- ---------- Photo storage --------------------------------------------

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

-- Files live at photos/{user_id}/...  Members can view all; you upload/delete
-- only inside your own folder.
drop policy if exists "photos read"   on storage.objects;
drop policy if exists "photos insert" on storage.objects;
drop policy if exists "photos delete" on storage.objects;
create policy "photos read" on storage.objects for select to authenticated
  using (bucket_id = 'photos');
create policy "photos insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
