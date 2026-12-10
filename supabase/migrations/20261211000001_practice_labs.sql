-- Practice labs (Excel Analytics Lab now; the Canva Design Studio will reuse these tables).
-- Every attempt is graded again on the server from the learner's submitted work: the browser's
-- own result is never trusted. XP pays once per exercise (unique ledger key + advisory lock),
-- so repeating an exercise or a new dataset can't farm XP. Learners can read their own rows.

create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lab text not null check (lab in ('excel', 'canva')),
  exercise_id text not null check (exercise_id ~ '^[a-z0-9-]{1,60}$'),
  variant int not null check (variant between 0 and 10000),
  percent int not null check (percent between 0 and 100),
  passed boolean not null,
  result jsonb not null,
  work jsonb not null,
  insight text check (insight is null or char_length(insight) <= 3000),
  ai_feedback text check (ai_feedback is null or char_length(ai_feedback) <= 6000),
  xp_awarded int not null default 0 check (xp_awarded between 0 and 200),
  created_at timestamptz not null default now()
);
create index if not exists practice_attempts_user_idx on public.practice_attempts (user_id, lab, exercise_id, created_at desc);
create index if not exists practice_attempts_created_idx on public.practice_attempts (created_at desc);

create table if not exists public.practice_xp (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lab text not null check (lab in ('excel', 'canva')),
  ref text not null check (ref ~ '^[a-z0-9-]{1,80}$'),
  xp int not null check (xp between 0 and 200),
  created_at timestamptz not null default now(),
  primary key (user_id, lab, ref)
);
create index if not exists practice_xp_created_idx on public.practice_xp (created_at desc);

do $$
declare t text;
begin
  foreach t in array array['practice_attempts', 'practice_xp'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists "%s own or admin select" on public.%I', t, t);
    execute format('create policy "%s own or admin select" on public.%I for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))', t, t);
  end loop;
end $$;

/** Records a graded attempt and, on the first pass of an exercise, its XP (plus streak). Server only. */
create or replace function public.record_practice_attempt(
  p_user_id uuid, p_lab text, p_exercise_id text, p_variant int, p_percent int, p_passed boolean,
  p_result jsonb, p_work jsonb, p_insight text, p_xp int
)
returns table (attempt_id uuid, xp_awarded int, best_percent int, attempts int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_last date;
  v_streak int;
  v_rows int;
  v_xp int := 0;
  v_id uuid;
begin
  if p_xp < 0 or p_xp > 200 then raise exception 'xp out of range'; end if;
  perform pg_advisory_xact_lock(hashtext('px:' || p_user_id::text));
  if p_passed and p_xp > 0 then
    insert into practice_xp (user_id, lab, ref, xp) values (p_user_id, p_lab, p_exercise_id, p_xp) on conflict do nothing;
    get diagnostics v_rows = row_count;
    if v_rows > 0 then v_xp := p_xp; end if;
  end if;
  insert into practice_attempts (user_id, lab, exercise_id, variant, percent, passed, result, work, insight, xp_awarded)
    values (p_user_id, p_lab, p_exercise_id, p_variant, p_percent, p_passed, p_result, p_work, p_insight, v_xp)
    returning id into v_id;
  -- any graded attempt counts as activity for the streak; XP only on the first pass
  insert into user_statistics (user_id) values (p_user_id) on conflict (user_id) do nothing;
  select last_active_date, current_streak into v_last, v_streak from user_statistics where user_id = p_user_id for update;
  if v_last = v_today then v_streak := greatest(v_streak, 1);
  elsif v_last = v_today - 1 then v_streak := v_streak + 1;
  else v_streak := 1;
  end if;
  update user_statistics
    set total_xp = total_xp + v_xp,
        current_streak = v_streak,
        longest_streak = greatest(longest_streak, v_streak),
        last_active_date = v_today,
        updated_at = now()
  where user_id = p_user_id;
  return query
    select v_id, v_xp,
      (select max(a.percent)::int from practice_attempts a where a.user_id = p_user_id and a.lab = p_lab and a.exercise_id = p_exercise_id),
      (select count(*)::int from practice_attempts a where a.user_id = p_user_id and a.lab = p_lab and a.exercise_id = p_exercise_id);
end;
$$;
revoke all on function public.record_practice_attempt(uuid, text, text, int, int, boolean, jsonb, jsonb, text, int) from public, anon, authenticated;
grant execute on function public.record_practice_attempt(uuid, text, text, int, int, boolean, jsonb, jsonb, text, int) to service_role;

-- ---------------------------------------------------------------- weekly league counts practice-lab XP too
create or replace function public.weekly_leaderboard()
returns table (rank int, display_name text, xp int, lessons int, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with wk as (
    select (date_trunc('week', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi') as start_at
  ),
  earned as (
    select s.user_id, s.xp_awarded as xp from exercise_submissions s, wk where s.created_at >= wk.start_at
    union all
    select l.user_id, l.xp_awarded from lab_runs l, wk where l.created_at >= wk.start_at
    union all
    select f.user_id, f.xp from freelance_xp f, wk where f.created_at >= wk.start_at
    union all
    select x.user_id, x.xp from practice_xp x, wk where x.created_at >= wk.start_at
  ),
  totals as (
    select user_id, sum(xp)::int as xp from earned group by user_id having sum(xp) > 0
  ),
  ranked as (
    select t.user_id, t.xp,
           (rank() over (order by t.xp desc))::int as rnk,
           row_number() over (order by t.xp desc, t.user_id) as rn
    from totals t
  )
  select r.rnk,
         coalesce(nullif(trim(split_part(p.full_name, ' ', 1)), ''), 'Learner')
           || case when nullif(split_part(trim(p.full_name), ' ', 2), '') is not null
                   then ' ' || upper(left(split_part(trim(p.full_name), ' ', 2), 1)) || '.' else '' end,
         r.xp,
         coalesce(us.lessons_completed, 0),
         r.user_id = auth.uid()
  from ranked r
  join profiles p on p.id = r.user_id
  left join user_statistics us on us.user_id = r.user_id
  where r.rn <= 20 or r.user_id = auth.uid()
  order by r.rnk, r.rn;
$$;
revoke all on function public.weekly_leaderboard() from public, anon;
grant execute on function public.weekly_leaderboard() to authenticated;
