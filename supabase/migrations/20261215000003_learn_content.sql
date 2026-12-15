-- Editable Learn content. The lessons written in code stay the base; these tables hold admin edits
-- on top (a row with a code id overrides it, a new id adds a module or lesson). Learner progress is
-- keyed by lesson id, so editing, moving or archiving a lesson never loses progress. Nothing is
-- deleted: "archived" hides it. Learners read only published rows; admins also see drafts.
create table if not exists public.learn_modules (
  id text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  course_slug text not null check (course_slug ~ '^[a-z0-9-]{1,60}$'),
  title jsonb not null,
  blurb jsonb not null default '{"en":"","ur":""}'::jsonb,
  sort int not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create table if not exists public.learn_lessons (
  id text primary key check (id ~ '^[a-z0-9-]{2,80}$'),
  course_slug text not null check (course_slug ~ '^[a-z0-9-]{1,60}$'),
  module_id text not null check (module_id ~ '^[a-z0-9-]{2,60}$'),
  sort int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  data jsonb not null check (pg_column_size(data) <= 60000),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.learn_modules enable row level security;
alter table public.learn_lessons enable row level security;
revoke all on public.learn_modules, public.learn_lessons from anon, authenticated;
grant select on public.learn_modules, public.learn_lessons to anon, authenticated;
drop policy if exists "learn modules read" on public.learn_modules;
create policy "learn modules read" on public.learn_modules for select to anon, authenticated using (status = 'published' or (select public.is_admin()));
drop policy if exists "learn lessons read" on public.learn_lessons;
create policy "learn lessons read" on public.learn_lessons for select to anon, authenticated using (status = 'published' or (select public.is_admin()));
