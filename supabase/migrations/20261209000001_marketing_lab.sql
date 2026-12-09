-- Marketing Lab (Facebook Ads Manager simulation).
-- One row per simulated campaign run. Rows are written only by the server route
-- /api/lab/runs through record_lab_run(), which recomputes the results itself, so a
-- learner can't award themselves XP or fake results. Learners can read their own runs.
-- Lab XP counts towards total XP, the streak, the daily goal and the weekly league.

create table if not exists public.lab_runs (
  id uuid primary key,                         -- request id from the app (makes a repeat safe)
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('facebook-ads')),
  challenge_slug text not null check (challenge_slug ~ '^[a-z0-9-]{1,60}$'),
  business_slug text not null check (business_slug ~ '^[a-z0-9-]{1,60}$'),
  config jsonb not null check (pg_column_size(config) <= 20000),
  metrics jsonb not null check (pg_column_size(metrics) <= 20000),
  quality int not null check (quality between 0 and 100),
  goal_met boolean not null default false,
  xp_awarded int not null default 0 check (xp_awarded >= 0),
  sim_version text not null,
  created_at timestamptz not null default now()
);
create index if not exists lab_runs_user_created_idx on public.lab_runs (user_id, created_at desc);
create index if not exists lab_runs_user_challenge_idx on public.lab_runs (user_id, platform, challenge_slug);
create index if not exists lab_runs_created_idx on public.lab_runs (created_at desc);

alter table public.lab_runs enable row level security;
revoke all on public.lab_runs from anon, authenticated;
grant select on public.lab_runs to authenticated;
drop policy if exists "lab runs own or admin select" on public.lab_runs;
create policy "lab runs own or admin select" on public.lab_runs for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

/**
 * Saves one simulated run and awards XP (server only).
 * XP per challenge is capped at the challenge's XP: a run only adds the difference between
 * what it is worth and what that challenge has already given (free practice: per business).
 * Returns { run_id, xp_awarded, duplicate }.
 */
create or replace function public.record_lab_run(
  p_request_id uuid,
  p_user_id uuid,
  p_platform text,
  p_challenge_slug text,
  p_business_slug text,
  p_config jsonb,
  p_metrics jsonb,
  p_quality int,
  p_goal_met boolean,
  p_xp int,
  p_sim_version text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing lab_runs;
  v_prev int;
  v_xp int;
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_last date;
  v_streak int;
begin
  if p_xp < 0 or p_xp > 100 then raise exception 'xp out of range'; end if;

  -- One learner at a time, so two runs at once can't both take the same XP.
  perform pg_advisory_xact_lock(hashtext('lab:' || p_user_id::text));

  select * into v_existing from lab_runs where id = p_request_id;
  if found then
    if v_existing.user_id <> p_user_id then raise exception 'request id belongs to another user'; end if;
    return jsonb_build_object('run_id', v_existing.id, 'xp_awarded', v_existing.xp_awarded, 'duplicate', true);
  end if;

  select coalesce(sum(xp_awarded), 0) into v_prev
  from lab_runs
  where user_id = p_user_id and platform = p_platform and challenge_slug = p_challenge_slug
    and (p_challenge_slug <> 'fb-free-practice' or business_slug = p_business_slug);
  v_xp := greatest(0, p_xp - v_prev);

  insert into lab_runs (id, user_id, platform, challenge_slug, business_slug, config, metrics, quality, goal_met, xp_awarded, sim_version)
  values (p_request_id, p_user_id, p_platform, p_challenge_slug, p_business_slug, p_config, p_metrics, p_quality, p_goal_met, v_xp, p_sim_version);

  -- XP and streak, exactly as for answers (days counted in Pakistan time)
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

  return jsonb_build_object('run_id', p_request_id, 'xp_awarded', v_xp, 'duplicate', false);
end;
$$;
revoke all on function public.record_lab_run(uuid, uuid, text, text, text, jsonb, jsonb, int, boolean, int, text) from public, anon, authenticated;
grant execute on function public.record_lab_run(uuid, uuid, text, text, text, jsonb, jsonb, int, boolean, int, text) to service_role;

-- ---------------------------------------------------------------- weekly league counts Lab XP too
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
