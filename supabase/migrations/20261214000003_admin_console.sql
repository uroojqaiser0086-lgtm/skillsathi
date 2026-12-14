-- Admin console: audit log, announcements, app settings and account suspension.
-- All admin writes go through server actions that re-check profiles.is_admin and use the service
-- role, so learners get no new write access. Every admin change is written to admin_audit_log.

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) <= 60),
  target_type text check (char_length(target_type) <= 40),
  target_id text check (char_length(target_id) <= 120),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
drop policy if exists "audit admin select" on public.admin_audit_log;
create policy "audit admin select" on public.admin_audit_log for select to authenticated using ((select public.is_admin()));

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  body jsonb not null,
  tone text not null default 'info' check (tone in ('info', 'success', 'warning')),
  audience text not null default 'all' check (audience ~ '^(all|[a-z0-9-]{1,60})$'),
  active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.announcements enable row level security;
revoke all on public.announcements from anon, authenticated;
grant select on public.announcements to authenticated;
drop policy if exists "announcements read live or admin" on public.announcements;
create policy "announcements read live or admin" on public.announcements for select to authenticated
  using ((active and starts_at <= now() and (ends_at is null or ends_at > now())) or (select public.is_admin()));

create table if not exists public.app_settings (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select on public.app_settings to authenticated;
drop policy if exists "app settings read" on public.app_settings;
create policy "app settings read" on public.app_settings for select to authenticated using (true);
insert into public.app_settings (key, value) values
  ('ai_enabled', 'true'::jsonb),
  ('ask_sathi_enabled', 'true'::jsonb),
  ('sequential_lessons', '{}'::jsonb),
  ('default_theme', '"original"'::jsonb)
on conflict (key) do nothing;

alter table public.profiles add column if not exists suspended boolean not null default false;
alter table public.profiles add column if not exists suspended_reason text check (char_length(suspended_reason) <= 300);
