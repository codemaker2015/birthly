# Birthly 🎂

Themed birthday surprises: countdown → wish → memory chest (collage) → video chest.
React + Vite + Supabase (database, storage, auth).

## Setup

1. **Run the database script.** Supabase Dashboard → SQL Editor → New query → paste
   [`supabase/schema.sql`](supabase/schema.sql) → Run. Safe to re-run whenever the file changes.
   It creates the tables, the public `birthly` storage bucket, access rules and the admin user.
2. `.env` already contains your Supabase URL + publishable key (see `.env.example`).
3. `npm install && npm run dev`
4. Recommended Supabase settings (Dashboard → Authentication):
   - **Multi-Factor → TOTP**: must be enabled (it is by default).
   - **Sign In / Providers → Email → "Confirm email"**: if ON, new users must click an emailed link before
     signing in (Supabase's built-in mailer is heavily rate-limited, ~2–4 emails/hour). Turn it OFF for
     instant sign-up — 2-step login still protects accounts. If you keep it ON, add your site URL under
     **URL Configuration → Redirect URLs** (e.g. `http://localhost:5173/**`).

## Who can do what

| | Sign-in | Can do |
|---|---|---|
| **Visitor** | none | open a published page at `/<custom-path>` |
| **Creator** | email + password **+ 6-digit authenticator code** | create / edit / delete **their own** surprises at `/account` |
| **Admin** | `admin` / `Tata@4321` at `/login` | see, open, edit and delete **all** surprises (with owner) at `/admin` |

Sign up at `/signup`. Right after creating the account the user scans a QR code with an authenticator app
(Google Authenticator, Authy, 1Password…) and confirms a code; from then on every sign-in asks for a code.
Creators who share their custom link (`/<custom-path>`) let anyone open that surprise.

These rules are enforced in the database (row-level security), not just in the UI: writes need a
2FA-verified session, files are stored under `<user id>/<project id>/…`, and the owner can't be changed.

## Early access password

When creating/editing a surprise, the optional **Early access** section lets the owner set a password.
Until the countdown ends, visitors only get the countdown (the server withholds the wish, photos and
video — they are not in the page or the API response). Under the countdown there's a
"🔑 Have an early access password?" link; entering the right password opens the surprise immediately.

- Passwords are stored hashed (bcrypt) in a table the API can't read; owners can change or remove them
  but never read them back.
- The unlock time is checked on the **server clock**, so changing a device's clock doesn't skip the countdown.

## Notes

- Lost authenticator? Supabase Dashboard → Authentication → Users → the user → remove the MFA factor;
  they'll be asked to link a new app on next sign-in.
- The admin account is password-only (as requested). Change its password under Authentication → Users
  → `admin@birthly.app`.
- Hosting: any static host works, but it needs an SPA fallback so `/<custom-path>` serves `index.html`.
  `vercel.json` covers Vercel and `public/_redirects` covers Netlify/Cloudflare.
- Vercel: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under Project → Settings →
  Environment Variables (`.env` isn't uploaded), then redeploy. Also add your Vercel URL under Supabase →
  Authentication → URL Configuration (Site URL / Redirect URLs) if email confirmation is on.
