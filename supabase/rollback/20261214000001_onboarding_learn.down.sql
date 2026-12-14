-- Rollback for 20261214000001_onboarding_learn.sql (removes learn attempts first)
delete from public.practice_attempts where lab = 'learn';
delete from public.practice_xp where lab = 'learn';
alter table public.practice_attempts drop constraint if exists practice_attempts_lab_check;
alter table public.practice_attempts add constraint practice_attempts_lab_check check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross'));
alter table public.practice_xp drop constraint if exists practice_xp_lab_check;
alter table public.practice_xp add constraint practice_xp_lab_check check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross'));
revoke update (preferences) on public.profiles from authenticated;
alter table public.profiles drop constraint if exists profiles_preferences_size;
alter table public.profiles drop column if exists preferences;
drop table if exists public.user_courses;
