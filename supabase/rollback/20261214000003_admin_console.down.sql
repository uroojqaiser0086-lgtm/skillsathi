alter table public.profiles drop column if exists suspended_reason;
alter table public.profiles drop column if exists suspended;
drop table if exists public.app_settings;
drop table if exists public.announcements;
drop table if exists public.admin_audit_log;
