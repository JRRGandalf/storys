# Rotem's Posts

Private, invite-only photo app: posts + 24h stories, Hebrew/English, installs to the Home Screen on iPhone and Android.

**Stack:** React + Vite + TypeScript (web app / PWA) · Supabase (login, database, photo storage) · Vercel (hosting)

---

## Setup (one time, ~20 min)

### 1. Install the project
Unzip, open the folder in VS Code, then in the terminal (View → Terminal):
```bash
npm install
```

### 2. Database (Supabase)
1. Supabase → your project → **SQL Editor** → **New query**
2. Paste all of `supabase/setup.sql` → **Run**
3. New query → paste `supabase/admin-invite.sql` → change `ROTEMADM` to your own 8-character code if you want → **Run**

### 3. Turn off public sign-ups
**Authentication → Sign In / Providers**:
- Turn **off** "Allow new users to sign up"
- Keep the **Email** provider enabled ("Confirm email" doesn't matter)

Accounts are created only through invite codes.

### 4. Server functions (Supabase)
**Edge Functions → Deploy a new function → Via Editor**, twice:

| Name | Code | "Verify JWT" setting |
|---|---|---|
| `redeem-invite` | `supabase/functions/redeem-invite/index.ts` | **OFF** (new users don't have a login yet) |
| `cleanup-stories` | `supabase/functions/cleanup-stories/index.ts` | ON |

Paste the code, deploy, then open the function's **Settings** to set Verify JWT.

### 5. Connect the app to Supabase
Copy `.env.example` to a new file called `.env` and fill in both values from **Project Settings → API / API Keys**:
- Project URL
- anon / publishable key (safe to use in the app)

### 6. Create your admin account (on your computer)
```bash
npm run dev
```
Open `http://localhost:5173/join/ROTEMADM` (your code from step 2), pick a username + password. You're now the admin, and the **Invite** button shows on the Home screen.

### 7. Push to GitHub
```bash
git init
git add .
git commit -m "first version"
git branch -M main
git remote add origin https://github.com/JRRGandalf/storys.git
git push -u origin main
```
`.env` is ignored by git on purpose.

### 8. Deploy on Vercel
1. Vercel → **Add New → Project** → import `storys`
2. Framework: **Vite** (detected automatically)
3. **Environment Variables**: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (same values as `.env`)
4. **Deploy**. You get a link like `storys.vercel.app` (rename the project in Settings to change it).

From now on, every `git push` updates the live app automatically.

### 9. Install on your phone
- **iPhone:** open the link in **Safari** → Share ⬆︎ → **Add to Home Screen** → open the app → "I already have an account" → log in **once**.
- **Android:** open in Chrome → log in → ⋮ menu → **Add to Home screen**.

You stay logged in after that.

---

## Inviting people
Home → **Invite** → **Share** → send on WhatsApp. Each link works once and expires after 7 days.

What they see:
- **iPhone:** Safari shows "Add to Home Screen" steps and their code → they open the app → paste the code → pick a username/password → in.
- **Android:** they join straight from the link, then add it to the Home screen.

---

## How things are stored
- **Photos:** private Supabase Storage bucket `photos/{user_id}/…`, shrunk on the phone to max 1440px (~300 KB) plus a 400px thumbnail for the profile grid.
- **Posts/stories:** `posts` table. Stories get `expires_at = +24h` from the database; expired ones are hidden immediately and deleted (with their photos) once a day.
- **"Seen" stories:** remembered on each phone only.
- **Logins:** username + password. Under the hood, Supabase gets a hidden email derived from the username.

## Project map
```
supabase/setup.sql              tables, security rules, storage
supabase/admin-invite.sql       your first (admin) invite
supabase/functions/             redeem-invite, cleanup-stories
src/pages/                      Home, NewPost, Profile, PostPage, Join, Login
src/components/                 PostCard, StoriesRow, StoryViewer, InviteSheet, TabBar…
src/lib/                        supabase client, auth, i18n (he/en), image resize, signed URLs
src/styles.css                  colors & layout (pink theme at the top)
public/                         icons, manifest, service worker
```

## Troubleshooting
- **"Something went wrong" when joining:** Supabase → Edge Functions → `redeem-invite` → **Logs**.
- **Logs say "Invalid API key":** Edge Functions → **Secrets** → add `SERVICE_KEY` = your **secret / service_role** key (Project Settings → API Keys). Never put this key in `.env` or the app.
- **Blank page saying Supabase settings are missing:** `.env` (local) or the Vercel environment variables aren't set. Redeploy after adding them.
- **Hebrew username won't log in:** usernames are matched ignoring upper/lower case and extra spaces. Use exactly the name chosen at join.
