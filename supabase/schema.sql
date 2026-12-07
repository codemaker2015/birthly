-- Birthly — run this in Supabase Dashboard → SQL Editor → New query → Run.
-- Safe to re-run at any time (it only adds / replaces things).
--
-- Roles
--   • admin  (admin / <password>, mapped to admin@birthly.app): sees + manages ALL projects
--   • users  (sign up with email + password, then must link an authenticator app):
--            create / edit / delete THEIR OWN projects. Writes require a 2FA-verified session (aal2).
--   • everyone (no login): can open published project pages — but only through the get_project()
--            function, which withholds the wish/photos/video until the birthday time has passed
--            (server clock) or the project's early-access password is supplied.

create extension if not exists pgcrypto;

-- ───────────── helpers ─────────────
create or replace function public.is_admin() returns boolean
language sql stable as $$ select coalesce(auth.jwt() ->> 'email', '') = 'admin@birthly.app' $$;

create or replace function public.has_aal2() returns boolean
language sql stable as $$ select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' $$;

-- ───────────── profiles (one row per account; emails are NOT public) ─────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text not null default '',
  created_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── projects ─────────────
create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  birthday_at   timestamptz not null,
  timezone      text not null default 'UTC',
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
alter table public.projects add column if not exists has_early_password boolean not null default false;
alter table public.projects add column if not exists owner_id uuid references public.profiles(id) on delete cascade;

alter table public.projects drop constraint if exists projects_slug_check;
alter table public.projects add constraint projects_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
         and char_length(slug) between 2 and 60
         and slug not in ('admin','api','assets','login','signup','account','mfa','static'));

-- the owner is always the signed-in caller and can never be changed from the browser
create or replace function public.projects_owner_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.owner_id := coalesce(auth.uid(), new.owner_id);
  else
    new.owner_id := old.owner_id;
  end if;
  return new;
end $$;
drop trigger if exists projects_owner_guard on public.projects;
create trigger projects_owner_guard before insert or update on public.projects
  for each row execute function public.projects_owner_guard();

alter table public.projects enable row level security;
drop policy if exists "projects public read"   on public.projects;
drop policy if exists "projects read own or admin" on public.projects;
drop policy if exists "projects admin insert"  on public.projects;
drop policy if exists "projects admin update"  on public.projects;
drop policy if exists "projects admin delete"  on public.projects;
drop policy if exists "projects insert"        on public.projects;
drop policy if exists "projects update"        on public.projects;
drop policy if exists "projects delete"        on public.projects;

-- The table itself is NOT publicly readable any more: visitors go through get_project() below.
create policy "projects read own or admin" on public.projects for select to authenticated
  using (public.is_admin() or owner_id = auth.uid());
create policy "projects insert" on public.projects for insert to authenticated
  with check (public.is_admin() or (public.has_aal2() and owner_id = auth.uid()));
create policy "projects update" on public.projects for update to authenticated
  using      (public.is_admin() or (public.has_aal2() and owner_id = auth.uid()))
  with check (public.is_admin() or (public.has_aal2() and owner_id = auth.uid()));
create policy "projects delete" on public.projects for delete to authenticated
  using (public.is_admin() or (public.has_aal2() and owner_id = auth.uid()));

-- ───────────── early-access password + public read path ─────────────
-- Password hashes live in their own table that nobody can read through the API.
create table if not exists public.project_secrets (
  project_id           uuid primary key references public.projects(id) on delete cascade,
  early_password_hash  text not null
);
alter table public.project_secrets enable row level security;   -- no policies = API access denied
revoke all on public.project_secrets from anon, authenticated;

-- What visitors see: everything once the time has come, otherwise only the bare minimum for the countdown.
create or replace function public.get_project(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare p public.projects;
begin
  select * into p from public.projects where slug = p_slug;
  if not found then return null; end if;
  if now() >= p.birthday_at then
    return (to_jsonb(p) - 'owner_id') || jsonb_build_object('locked', false, 'server_now', now());
  end if;
  return jsonb_build_object(
    'locked', true, 'server_now', now(), 'id', p.id, 'slug', p.slug, 'name', p.name,
    'birthday_at', p.birthday_at, 'timezone', p.timezone, 'theme', p.theme, 'text_style', p.text_style,
    'has_early_password', p.has_early_password,
    'title', '', 'description', '', 'photo_url', null, 'collage_urls', '[]'::jsonb, 'video_url', null);
end $$;

-- Early access: returns the full project only when the password matches.
create or replace function public.unlock_project(p_slug text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare p public.projects; h text;
begin
  select * into p from public.projects where slug = p_slug;
  if not found then return null; end if;
  select early_password_hash into h from public.project_secrets where project_id = p.id;
  if h is null or p_password is null or crypt(p_password, h) <> h then return null; end if;
  return (to_jsonb(p) - 'owner_id') || jsonb_build_object('locked', false, 'early', true, 'server_now', now());
end $$;

-- Owner (2FA-verified) or admin sets / changes / removes (empty password) the early-access password.
create or replace function public.set_early_password(p_project uuid, p_password text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare p public.projects;
begin
  select * into p from public.projects where id = p_project;
  if not found then raise exception 'Project not found'; end if;
  if not (public.is_admin() or (public.has_aal2() and p.owner_id = auth.uid())) then
    raise exception 'Not allowed';
  end if;
  if coalesce(btrim(p_password), '') = '' then
    delete from public.project_secrets where project_id = p_project;
    update public.projects set has_early_password = false where id = p_project;
  else
    if char_length(p_password) < 4 then raise exception 'Password must be at least 4 characters'; end if;
    insert into public.project_secrets (project_id, early_password_hash)
    values (p_project, crypt(p_password, gen_salt('bf', 10)))
    on conflict (project_id) do update set early_password_hash = excluded.early_password_hash;
    update public.projects set has_early_password = true where id = p_project;
  end if;
end $$;

-- Is this custom link free? (needed because other people's projects are no longer readable)
create or replace function public.slug_available(p_slug text, p_exclude uuid default null) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.projects where slug = p_slug and (p_exclude is null or id <> p_exclude))
$$;

grant execute on function public.get_project(text)            to anon, authenticated;
grant execute on function public.unlock_project(text, text)   to anon, authenticated;
grant execute on function public.set_early_password(uuid, text) to authenticated;
grant execute on function public.slug_available(text, uuid)   to anon, authenticated;

-- ───────────── storage bucket (photos, collage images, video) ─────────────
-- files live under  <user id>/<project id>/...  so users can only touch their own folder
insert into storage.buckets (id, name, public, file_size_limit)
values ('birthly', 'birthly', true, 52428800)   -- 50 MB per file
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "birthly public read"  on storage.objects;
drop policy if exists "birthly admin insert" on storage.objects;
drop policy if exists "birthly admin update" on storage.objects;
drop policy if exists "birthly admin delete" on storage.objects;
drop policy if exists "birthly admin all"    on storage.objects;
drop policy if exists "birthly owner insert" on storage.objects;
drop policy if exists "birthly owner update" on storage.objects;
drop policy if exists "birthly owner delete" on storage.objects;

create policy "birthly public read" on storage.objects for select using (bucket_id = 'birthly');
create policy "birthly admin all" on storage.objects for all to authenticated
  using (bucket_id = 'birthly' and public.is_admin())
  with check (bucket_id = 'birthly' and public.is_admin());
create policy "birthly owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'birthly' and public.has_aal2() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "birthly owner update" on storage.objects for update to authenticated
  using (bucket_id = 'birthly' and public.has_aal2() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "birthly owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'birthly' and public.has_aal2() and (storage.foldername(name))[1] = auth.uid()::text);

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
      '{"provider":"email","providers":["email"]}', '{"full_name":"Admin"}', now(), now(),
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

-- make sure every existing account has a profile (covers the admin user above)
insert into public.profiles (id, email, full_name)
select id, email, coalesce(raw_user_meta_data ->> 'full_name', '') from auth.users
on conflict (id) do nothing;
