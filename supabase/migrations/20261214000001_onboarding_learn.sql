-- Personalised onboarding and Learn modules.
-- 1) user_courses: the courses a learner picked and how confident they feel in each. Self-reported
--    confidence only personalises suggestions; it never awards XP, mastery or completion.
--    Removing a course sets active = false, so no earlier work is lost.
-- 2) profiles.preferences: appearance (theme, light/dark), avatar and similar settings.
-- 3) Learn lessons reuse practice_attempts/practice_xp (lab 'learn'): XP once per lesson, streaks.

create table if not exists public.user_courses (
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_slug text not null check (course_slug ~ '^[a-z0-9-]{1,60}$'),
  confidence text not null default 'beginner' check (confidence in ('beginner', 'intermediate', 'advanced')),
  active boolean not null default true,
  selected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, course_slug)
);
alter table public.user_courses enable row level security;
revoke all on public.user_courses from anon, authenticated;
grant select, insert, update (user_id, course_slug, confidence, active, updated_at) on public.user_courses to authenticated;
drop policy if exists "user_courses own or admin select" on public.user_courses;
create policy "user_courses own or admin select" on public.user_courses for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "user_courses own insert" on public.user_courses;
create policy "user_courses own insert" on public.user_courses for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "user_courses own update" on public.user_courses;
create policy "user_courses own update" on public.user_courses for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter table public.profiles add column if not exists preferences jsonb not null default '{}'::jsonb;
alter table public.profiles drop constraint if exists profiles_preferences_size;
alter table public.profiles add constraint profiles_preferences_size check (pg_column_size(preferences) <= 8000);
grant update (preferences) on public.profiles to authenticated;

alter table public.practice_attempts drop constraint if exists practice_attempts_lab_check;
alter table public.practice_attempts add constraint practice_attempts_lab_check check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross', 'learn'));
alter table public.practice_xp drop constraint if exists practice_xp_lab_check;
alter table public.practice_xp add constraint practice_xp_lab_check check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross', 'learn'));
