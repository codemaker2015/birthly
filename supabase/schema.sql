-- Birthly — run this ONCE in Supabase Dashboard → SQL Editor → New query → Run.
-- It creates: the projects table, the public storage bucket, row-level-security
-- policies (everyone can read, only the admin can write) and the admin login.
--
-- Admin login (used on /admin/login):   username: admin    password: Tata@4321
-- (the app maps the username "admin" to the email admin@birthly.app)

create extension if not exists pgcrypto;

-- ───────────── table ─────────────
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique
                check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
                       and char_length(slug) between 2 and 60
                       and slug not in ('admin','demo','api','assets','login','static')),
  name          text not null,
  birthday_at   timestamptz not null,
  timezone      text not null default 'UTC',   -- IANA zone the date/time was entered in, e.g. Asia/Kolkata
  title         text not null default '',
  description   text not null default '',
  photo_url     text,
  theme         text not null default 'golden',
  text_style    text not null default 'elegant',
  collage_urls  text[] not null default '{}',
  video_url     text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.projects add column if not exists timezone text not null default 'UTC';
alter table public.projects enable row level security;

drop policy if exists "projects public read"  on public.projects;
drop policy if exists "projects admin insert" on public.projects;
drop policy if exists "projects admin update" on public.projects;
drop policy if exists "projects admin delete" on public.projects;

create policy "projects public read"  on public.projects for select using (true);
create policy "projects admin insert" on public.projects for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'admin@birthly.app');
create policy "projects admin update" on public.projects for update to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@birthly.app')
  with check ((auth.jwt() ->> 'email') = 'admin@birthly.app');
create policy "projects admin delete" on public.projects for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'admin@birthly.app');

-- ───────────── storage bucket (photos, collage images, video) ─────────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('birthly', 'birthly', true, 52428800)   -- 50 MB per file
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "birthly public read"  on storage.objects;
drop policy if exists "birthly admin insert" on storage.objects;
drop policy if exists "birthly admin update" on storage.objects;
drop policy if exists "birthly admin delete" on storage.objects;

create policy "birthly public read" on storage.objects for select
  using (bucket_id = 'birthly');
create policy "birthly admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'birthly' and (auth.jwt() ->> 'email') = 'admin@birthly.app');
create policy "birthly admin update" on storage.objects for update to authenticated
  using (bucket_id = 'birthly' and (auth.jwt() ->> 'email') = 'admin@birthly.app');
create policy "birthly admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'birthly' and (auth.jwt() ->> 'email') = 'admin@birthly.app');

-- ───────────── admin user ─────────────
do $$
declare uid uuid := gen_random_uuid();
begin
  if not exists (select 1 from auth.users where email = 'admin@birthly.app') then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
      'admin@birthly.app', crypt('<password>', gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (
      id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(), uid, uid::text,
      jsonb_build_object('sub', uid::text, 'email', 'admin@birthly.app', 'email_verified', true),
      'email', now(), now(), now()
    );
  end if;
end $$;
