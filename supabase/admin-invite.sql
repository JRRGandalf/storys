-- =====================================================================
-- Run ONCE, after setup.sql, to create YOUR admin invite.
-- Change ROTEMADM to any 8 letters/numbers you like, then open:
--   https://<your-app>.vercel.app/join/ROTEMADM
-- The account created with this code becomes the admin.
-- =====================================================================

insert into public.invites (token, make_admin, expires_at)
values ('ROTEMADM', true, now() + interval '7 days');
