-- SkillSathi database schema, row level security and functions.
-- Run this first in the Supabase SQL editor, then run supabase/seed.sql.
-- Safe to run on a fresh project. Re-running it will fail on "already exists".

create extension if not exists pgcrypto;

-- =====================================================================
-- Tables
-- =====================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'ur')),
  skill_level text not null default 'beginner' check (skill_level in ('beginner', 'some', 'confident')),
  learning_goals text[] not null default '{}' check (cardinality(learning_goals) <= 10),
  plan text not null default 'free' check (plan in ('free', 'premium')),
  is_admin boolean not null default false,
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name jsonb not null,                 -- {"en": "...", "ur": "..."}
  description jsonb not null,
  skill_category text not null,
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  status text not null default 'draft' check (status in ('published', 'draft', 'archived')),
  sort_order int not null default 0,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  slug text not null,
  title text not null,
  description jsonb not null,
  sequence int not null check (sequence > 0),
  meta jsonb not null default '{}',   -- title_ur, content_level
  unique (course_id, slug)
);
create index modules_course_seq_idx on public.modules (course_id, sequence);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  slug text not null,
  title text not null,
  content jsonb not null,             -- English and Roman Urdu: title, explanation, example, takeaways, sheet
  objectives jsonb not null default '[]',
  sequence int not null check (sequence > 0),
  unique (module_id, slug)
);
create index lessons_module_seq_idx on public.lessons (module_id, sequence);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  slug text not null unique,          -- x1-x3 and s1-s3 are marked by n8n
  type text not null check (type in ('mcq', 'true_false', 'short', 'scenario')),
  question jsonb not null,
  options jsonb,
  correct_answer jsonb not null,      -- hidden from learners
  evaluation_criteria jsonb,          -- rubric, hidden from learners
  explanation jsonb,                  -- returned only after answering
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  check_type text not null check (check_type in ('choice', 'number', 'formula', 'rubric')),
  sequence int not null default 1,
  meta jsonb not null default '{}'    -- scenario, placeholder
);
create index exercises_lesson_seq_idx on public.exercises (lesson_id, sequence);

create table public.user_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  completed_at timestamptz,
  score int check (score between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.exercise_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  submitted_answer text not null check (char_length(submitted_answer) <= 4000),
  score int check (score between 0 and 100),
  verdict text not null check (verdict in ('correct', 'partly', 'incorrect', 'unsure')),
  feedback jsonb not null default '{}',   -- {shown: [[en,ur]...], fix: [...], follow: {en,ur} | null}
  mistakes jsonb not null default '[]',
  confidence numeric(4, 3) check (confidence between 0 and 1),
  evaluation_source text not null check (evaluation_source in ('demo', 'n8n')),
  xp_awarded int not null default 0 check (xp_awarded >= 0),
  created_at timestamptz not null default now()
);
create index submissions_user_created_idx on public.exercise_submissions (user_id, created_at desc);
create index submissions_user_exercise_idx on public.exercise_submissions (user_id, exercise_id);

create table public.user_statistics (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  total_xp int not null default 0 check (total_xp >= 0),
  current_streak int not null default 0 check (current_streak >= 0),
  longest_streak int not null default 0 check (longest_streak >= 0),
  lessons_completed int not null default 0 check (lessons_completed >= 0),
  daily_goal int not null default 30 check (daily_goal between 5 and 500),
  last_active_date date,
  updated_at timestamptz not null default now()
);

create table public.ai_evaluation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  submission_id uuid references public.exercise_submissions (id) on delete set null,
  status text not null check (status in ('success', 'error', 'timeout', 'invalid_response')),
  model text,
  tokens int check (tokens >= 0),
  estimated_cost numeric(12, 6) check (estimated_cost >= 0),
  latency_ms int,
  error text,
  created_at timestamptz not null default now()
);
create index ai_logs_user_created_idx on public.ai_evaluation_logs (user_id, created_at desc);

create table public.usage_counters (
  user_id uuid not null references public.profiles (id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  ai_marked_count int not null default 0 check (ai_marked_count >= 0),
  primary key (user_id, month)
);

create table public.review_queue (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.exercise_submissions (id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);
create index review_queue_status_idx on public.review_queue (status, created_at desc);

create table public.error_log (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  message text not null,
  user_id uuid references public.profiles (id) on delete set null,
  details jsonb,
  created_at timestamptz not null default now()
);
create index error_log_created_idx on public.error_log (created_at desc);

-- Learner-safe view of exercises: no correct_answer, evaluation_criteria or explanation.
create view public.learner_exercises with (security_invoker = true) as
  select id, lesson_id, slug, type, question, options, difficulty, check_type, sequence, meta
  from public.exercises;

-- =====================================================================
-- Helper functions
-- =====================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

-- New auth user -> profile + statistics row.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), new.email)
  on conflict (id) do nothing;
  insert into public.user_statistics (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Called by learners (through the API) when they finish a lesson.
-- A lesson is complete when every exercise has a marked (not unsure) answer.
create or replace function public.complete_lesson(p_lesson_id uuid)
returns table (completed boolean, score int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_total int;
  v_done int;
  v_score int;
  v_was_completed boolean;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select count(*) into v_total from exercises e where e.lesson_id = p_lesson_id;
  if v_total = 0 then
    return query select false, null::int;
    return;
  end if;

  select count(*), coalesce(round(sum(b.best)::numeric / v_total), 0)
    into v_done, v_score
  from (
    select s.exercise_id, max(s.score) as best
    from exercise_submissions s
    join exercises e on e.id = s.exercise_id
    where s.user_id = v_uid and e.lesson_id = p_lesson_id and s.score is not null
    group by s.exercise_id
  ) b;

  if v_done < v_total then
    return query select false, null::int;
    return;
  end if;

  select (up.status = 'completed') into v_was_completed
  from user_progress up where up.user_id = v_uid and up.lesson_id = p_lesson_id;

  insert into user_progress (user_id, lesson_id, status, completed_at, score, updated_at)
  values (v_uid, p_lesson_id, 'completed', now(), v_score, now())
  on conflict (user_id, lesson_id) do update
    set status = 'completed',
        completed_at = coalesce(user_progress.completed_at, now()),
        score = excluded.score,
        updated_at = now();

  if not coalesce(v_was_completed, false) then
    update user_statistics set lessons_completed = lessons_completed + 1, updated_at = now() where user_id = v_uid;
  end if;

  return query select true, v_score;
end;
$$;

-- Called only by the server (service role) after an answer is marked.
-- Saves the submission and updates XP, streak, usage, logs and the review queue in one transaction.
-- XP for one exercise is capped at the best verdict ever earned on it (p_verdict_xp minus XP already given).
create or replace function public.record_submission(
  p_user_id uuid,
  p_exercise_id uuid,
  p_answer text,
  p_verdict text,
  p_score int,
  p_verdict_xp int,
  p_feedback jsonb,
  p_mistakes jsonb,
  p_confidence numeric,
  p_source text,
  p_ai_marked boolean,
  p_model text default null,
  p_tokens int default null,
  p_cost numeric default null,
  p_latency_ms int default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prev_xp int;
  v_xp int;
  v_sub_id uuid;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_month date := date_trunc('month', now() at time zone 'Asia/Karachi')::date;
  v_last date;
  v_streak int;
  v_used int := null;
  v_lesson uuid;
begin
  select coalesce(sum(xp_awarded), 0) into v_prev_xp
  from exercise_submissions where user_id = p_user_id and exercise_id = p_exercise_id;
  v_xp := greatest(0, p_verdict_xp - v_prev_xp);

  insert into exercise_submissions (user_id, exercise_id, submitted_answer, score, verdict, feedback, mistakes, confidence, evaluation_source, xp_awarded)
  values (p_user_id, p_exercise_id, left(p_answer, 4000), p_score, p_verdict, coalesce(p_feedback, '{}'), coalesce(p_mistakes, '[]'), p_confidence, p_source, v_xp)
  returning id into v_sub_id;

  -- XP and streak (days counted in Pakistan time)
  insert into user_statistics (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select last_active_date, current_streak into v_last, v_streak from user_statistics where user_id = p_user_id for update;
  if v_last = v_today then
    v_streak := greatest(v_streak, 1);
  elsif v_last = v_today - 1 then
    v_streak := v_streak + 1;
  else
    v_streak := 1;
  end if;
  update user_statistics
    set total_xp = total_xp + v_xp,
        current_streak = v_streak,
        longest_streak = greatest(longest_streak, v_streak),
        last_active_date = v_today,
        updated_at = now()
  where user_id = p_user_id;

  -- Lesson becomes "in progress" on the first answer
  select lesson_id into v_lesson from exercises where id = p_exercise_id;
  insert into user_progress (user_id, lesson_id, status) values (p_user_id, v_lesson, 'in_progress')
  on conflict (user_id, lesson_id) do nothing;

  if p_ai_marked then
    insert into usage_counters (user_id, month, ai_marked_count) values (p_user_id, v_month, 1)
    on conflict (user_id, month) do update set ai_marked_count = usage_counters.ai_marked_count + 1
    returning ai_marked_count into v_used;

    insert into ai_evaluation_logs (user_id, submission_id, status, model, tokens, estimated_cost, latency_ms)
    values (p_user_id, v_sub_id, 'success', p_model, p_tokens, p_cost, p_latency_ms);
  end if;

  if p_verdict = 'unsure' then
    insert into review_queue (submission_id, reason)
    values (v_sub_id, 'Marked unsure by ' || p_source || ' (confidence ' || coalesce(p_confidence::text, 'n/a') || ')');
  end if;

  return jsonb_build_object('submission_id', v_sub_id, 'xp_awarded', v_xp, 'used', v_used);
end;
$$;

-- =====================================================================
-- Privileges. Supabase grants everything to anon/authenticated by default;
-- take that away and grant back only what learners need.
-- =====================================================================

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant select on public.courses, public.modules, public.lessons to authenticated;
grant select (id, lesson_id, slug, type, question, options, difficulty, check_type, sequence, meta) on public.exercises to authenticated;
grant select on public.learner_exercises to authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, preferred_language, skill_level, learning_goals, onboarded_at) on public.profiles to authenticated;

grant select on public.user_statistics to authenticated;
grant update (daily_goal) on public.user_statistics to authenticated;

grant select on public.user_progress, public.exercise_submissions, public.usage_counters, public.ai_evaluation_logs to authenticated;

grant select on public.review_queue, public.error_log to authenticated;            -- RLS: admins only
grant update (status, resolved_at, resolved_by) on public.review_queue to authenticated; -- RLS: admins only

grant execute on function public.is_admin() to authenticated;
grant execute on function public.complete_lesson(uuid) to authenticated;
grant execute on function public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int) to service_role;

-- =====================================================================
-- Row level security
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.exercises enable row level security;
alter table public.user_progress enable row level security;
alter table public.exercise_submissions enable row level security;
alter table public.user_statistics enable row level security;
alter table public.ai_evaluation_logs enable row level security;
alter table public.usage_counters enable row level security;
alter table public.review_queue enable row level security;
alter table public.error_log enable row level security;

-- Content: any signed-in user can read; nobody but the service role can write.
create policy "courses readable" on public.courses for select to authenticated using (status = 'published' or (select public.is_admin()));
create policy "modules readable" on public.modules for select to authenticated using (true);
create policy "lessons readable" on public.lessons for select to authenticated using (true);
create policy "exercises readable" on public.exercises for select to authenticated using (true);

-- Profiles: own row (admins can read all). Column grants stop changes to plan and is_admin.
create policy "profiles select own" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles update own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Statistics: own row; only daily_goal is updatable (column grant).
create policy "stats select own" on public.user_statistics for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "stats update own" on public.user_statistics for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Learner data: read own rows only. Writes happen in record_submission / complete_lesson.
create policy "progress select own" on public.user_progress for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "submissions select own" on public.exercise_submissions for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "usage select own" on public.usage_counters for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "ai logs select own" on public.ai_evaluation_logs for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Admin only
create policy "review queue admin select" on public.review_queue for select to authenticated using ((select public.is_admin()));
create policy "review queue admin update" on public.review_queue for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "error log admin select" on public.error_log for select to authenticated using ((select public.is_admin()));
