# Birthly 🎂

Themed birthday surprises: countdown → wish → memory chest (collage) → video chest.
React + Vite + Supabase (database, storage, auth).

## Setup

1. **Run the database script once.** Supabase Dashboard → SQL Editor → New query → paste
   [`supabase/schema.sql`](supabase/schema.sql) → Run. It creates the `projects` table, the public
   `birthly` storage bucket, access policies and the admin user.
2. `.env` already contains your Supabase URL + publishable key (see `.env.example`).
3. `npm install && npm run dev`

## Admin

- Go to `/admin` → log in with **admin / Tata@4321**.
- Each project has: custom URL path, name, birthday date/time **+ timezone**, wish title/description,
  photo, overall theme, text style, up to 16 collage images, optional video (≤ 50 MB).
- Public page for a project: `/<your-custom-path>`. Try `/demo` for a sample (8-second countdown).

## Notes

- Only the admin account can write data or files (enforced by row-level security); anyone can read
  published pages. Optionally disable public sign-ups in Supabase → Authentication → Providers → Email.
- Changing the admin password: Supabase Dashboard → Authentication → Users → `admin@birthly.app`.
- Hosting: any static host works, but it needs an SPA fallback so `/<custom-path>` serves `index.html`
  (`public/_redirects` covers Netlify/Cloudflare; on Vercel add a rewrite to `/index.html`).
