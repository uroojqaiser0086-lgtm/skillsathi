-- Phase 1A: reliable AI quotas, request reservations, grading evidence and cost logging.
--
-- Non-destructive: only adds tables, nullable/defaulted columns, indexes and functions.
-- No existing rows are changed. record_submission keeps every existing parameter, so
-- the app version currently in production keeps working after this migration.
--
-- Design (roadmap v2.1, corrections I2, I3, I6):
--   * Every AI call first reserves a slot in ai_reservations, inside advisory locks.
--   * Monthly limits = committed usage (usage_counters) + reservations still in flight.
--   * Burst and global daily limits count every reservation made, including in-flight ones.
--   * reserve / commit / release can be repeated with the same request id (idempotent).
--   * A reservation that is never settled (crash, abandoned, timeout) expires after its TTL
--     and simply stops counting. Usage is only added on commit, so nothing has to be refunded.

-- ---------------------------------------------------------------- columns on existing tables

alter table public.usage_counters
  add column if not exists tutor_count int not null default 0 check (tutor_count >= 0),
  add column if not exists generated_count int not null default 0 check (generated_count >= 0),
  add column if not exists coach_count int not null default 0 check (coach_count >= 0);

alter table public.ai_evaluation_logs
  add column if not exists feature text not null default 'marking',
  add column if not exists reservation_id uuid,
  add column if not exists prompt_version text,
  add column if not exists verdict text,
  add column if not exists rules jsonb,
  add column if not exists n8n_execution_id text,
  add column if not exists input_tokens int check (input_tokens >= 0),
  add column if not exists output_tokens int check (output_tokens >= 0),
  add column if not exists tokens_estimated boolean,
  add column if not exists actual_cost numeric(12, 6) check (actual_cost >= 0),
  add column if not exists commercial_cost_est numeric(12, 6) check (commercial_cost_est >= 0);

do $$ begin
  alter table public.ai_evaluation_logs add constraint ai_logs_feature_chk
    check (feature in ('marking', 'tutor', 'generation', 'validation', 'coach', 'report'));
exception when duplicate_object then null; end $$;

create index if not exists ai_logs_created_idx on public.ai_evaluation_logs (created_at desc);
create index if not exists ai_logs_feature_created_idx on public.ai_evaluation_logs (feature, created_at desc);

alter table public.review_queue
  add column if not exists kind text not null default 'submission',
  add column if not exists admin_verdict text,
  add column if not exists admin_note text;

do $$ begin
  alter table public.review_queue add constraint review_kind_chk check (kind in ('submission', 'generated_question', 'tutor_flag'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.review_queue add constraint review_admin_verdict_chk check (admin_verdict is null or admin_verdict in ('correct', 'partly', 'incorrect', 'unsure'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.review_queue add constraint review_admin_note_len check (admin_note is null or length(admin_note) <= 1000);
exception when duplicate_object then null; end $$;

grant update (admin_verdict, admin_note) on public.review_queue to authenticated; -- RLS: admins only

-- ---------------------------------------------------------------- foreign-key indexes (advisor 0001)

create index if not exists ai_logs_submission_idx on public.ai_evaluation_logs (submission_id);
create index if not exists certificates_course_idx on public.certificates (course_id);
create index if not exists error_log_user_idx on public.error_log (user_id);
create index if not exists submissions_exercise_idx on public.exercise_submissions (exercise_id);
create index if not exists review_queue_resolved_by_idx on public.review_queue (resolved_by);
create index if not exists user_progress_lesson_idx on public.user_progress (lesson_id);

-- ---------------------------------------------------------------- reservations

create table if not exists public.ai_reservations (
  id uuid primary key,                                   -- request id (idempotency key) chosen by the app
  user_id uuid references public.profiles (id) on delete cascade,  -- null for system jobs
  feature text not null check (feature in ('marking', 'tutor', 'generation', 'validation', 'coach', 'report')),
  month date not null check (extract(day from month) = 1),
  status text not null default 'reserved' check (status in ('reserved', 'committed', 'released', 'expired')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  settled_at timestamptz,
  submission_id uuid references public.exercise_submissions (id) on delete set null,
  release_reason text check (release_reason is null or length(release_reason) <= 200)
);
create index if not exists ai_res_user_created_idx on public.ai_reservations (user_id, created_at desc);
create index if not exists ai_res_created_idx on public.ai_reservations (created_at desc);
create index if not exists ai_res_open_idx on public.ai_reservations (expires_at) where status = 'reserved';
create index if not exists ai_res_submission_idx on public.ai_reservations (submission_id);

alter table public.ai_reservations enable row level security;
revoke all on public.ai_reservations from anon, authenticated;
grant select on public.ai_reservations to authenticated;  -- RLS: admins only
drop policy if exists "ai reservations admin select" on public.ai_reservations;
create policy "ai reservations admin select" on public.ai_reservations for select to authenticated using ((select public.is_admin()));

/** Committed usage for one feature this month (the counter column that feature uses). */
create or replace function public.ai_usage_count(p_user_id uuid, p_feature text, p_month date)
returns int language sql stable security definer set search_path = public as $$
  select coalesce((
    select case p_feature
             when 'marking' then ai_marked_count
             when 'tutor' then tutor_count
             when 'generation' then generated_count
             when 'validation' then generated_count
             else coach_count
           end
    from usage_counters where user_id = p_user_id and month = p_month), 0)
$$;

/**
 * Reserves one AI call. Returns jsonb:
 *   { ok: true,  code: 'reserved' | 'already_reserved', reservation_id, used, inflight, limit }
 *   { ok: false, code: 'limit_reached' | 'rate_limited' | 'global_cap' | 'already_committed'
 *                     | 'already_released' | 'already_expired' | 'key_conflict', ... , retry_after_s }
 */
create or replace function public.reserve_ai_call(
  p_request_id uuid,
  p_user_id uuid,
  p_feature text,
  p_monthly_limit int,
  p_burst_per_minute int,
  p_global_daily_cap int,
  p_ttl_seconds int default 120
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_month date;
  v_day_start timestamptz;
  v_row ai_reservations;
  v_used int := 0;
  v_inflight int := 0;
  v_recent int;
  v_oldest timestamptz;
  v_today int;
begin
  if p_request_id is null then raise exception 'request id is required'; end if;
  if p_feature not in ('marking', 'tutor', 'generation', 'validation', 'coach', 'report') then
    raise exception 'unknown AI feature %', p_feature;
  end if;
  if p_ttl_seconds is null or p_ttl_seconds < 10 or p_ttl_seconds > 900 then
    raise exception 'ttl must be between 10 and 900 seconds';
  end if;

  -- Serialise reservations: first per user, then globally (always in this order, so no deadlocks).
  perform pg_advisory_xact_lock(hashtextextended('ai_res_user:' || coalesce(p_user_id::text, 'system'), 0));
  perform pg_advisory_xact_lock(hashtextextended('ai_res_global', 0));
  v_now := clock_timestamp();  -- time after any wait for the locks
  v_month := date_trunc('month', v_now at time zone 'Asia/Karachi')::date;
  v_day_start := date_trunc('day', v_now at time zone 'Asia/Karachi') at time zone 'Asia/Karachi';

  -- Idempotency: the same request id always gets the same answer.
  select * into v_row from ai_reservations where id = p_request_id;
  if found then
    if v_row.user_id is distinct from p_user_id or v_row.feature <> p_feature then
      return jsonb_build_object('ok', false, 'code', 'key_conflict');
    end if;
    if v_row.status = 'reserved' and v_row.expires_at > v_now then
      return jsonb_build_object('ok', true, 'code', 'already_reserved', 'reservation_id', v_row.id);
    end if;
    return jsonb_build_object('ok', false, 'code',
      'already_' || case when v_row.status = 'reserved' then 'expired' else v_row.status end);
  end if;

  -- Monthly limit: committed usage + requests still in flight.
  if p_user_id is not null and p_monthly_limit is not null then
    v_used := ai_usage_count(p_user_id, p_feature, v_month);
    select count(*) into v_inflight from ai_reservations
      where user_id = p_user_id and feature = p_feature and month = v_month
        and status = 'reserved' and expires_at > v_now;
    if v_used + v_inflight >= p_monthly_limit then
      return jsonb_build_object('ok', false, 'code', 'limit_reached', 'used', v_used, 'inflight', v_inflight, 'limit', p_monthly_limit);
    end if;
  end if;

  -- Burst limit: every AI request this user started in the last 60 seconds, any feature, any outcome.
  if p_user_id is not null and p_burst_per_minute is not null then
    select count(*), min(created_at) into v_recent, v_oldest from ai_reservations
      where user_id = p_user_id and created_at > v_now - interval '60 seconds';
    if v_recent >= p_burst_per_minute then
      return jsonb_build_object('ok', false, 'code', 'rate_limited',
        'retry_after_s', greatest(1, ceil(60 - extract(epoch from (v_now - v_oldest))))::int);
    end if;
  end if;

  -- Global daily cap: every AI request started today (Pakistan time), all users, all features.
  if p_global_daily_cap is not null then
    select count(*) into v_today from ai_reservations where created_at >= v_day_start;
    if v_today >= p_global_daily_cap then
      return jsonb_build_object('ok', false, 'code', 'global_cap');
    end if;
  end if;

  insert into ai_reservations (id, user_id, feature, month, status, created_at, expires_at)
  values (p_request_id, p_user_id, p_feature, v_month, 'reserved', v_now, v_now + make_interval(secs => p_ttl_seconds));

  return jsonb_build_object('ok', true, 'code', 'reserved', 'reservation_id', p_request_id,
    'used', v_used, 'inflight', v_inflight + 1, 'limit', p_monthly_limit);
end;
$$;

/**
 * Settles a reservation as used and adds it to the monthly counter. Idempotent:
 * committing twice counts once. A reservation that expired while the AI was still
 * answering can still be committed (the AI call really happened).
 */
create or replace function public.commit_ai_call(p_request_id uuid, p_submission_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row ai_reservations;
  v_used int;
begin
  select * into v_row from ai_reservations where id = p_request_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_row.status = 'committed' then
    return jsonb_build_object('ok', true, 'code', 'already_committed', 'submission_id', v_row.submission_id,
      'used', case when v_row.user_id is null then null else ai_usage_count(v_row.user_id, v_row.feature, v_row.month) end);
  end if;
  if v_row.status = 'released' then return jsonb_build_object('ok', false, 'code', 'already_released'); end if;

  update ai_reservations set status = 'committed', settled_at = clock_timestamp(), submission_id = coalesce(p_submission_id, submission_id)
  where id = p_request_id;

  if v_row.user_id is not null then
    insert into usage_counters (user_id, month, ai_marked_count, tutor_count, generated_count, coach_count)
    values (v_row.user_id, v_row.month,
            (v_row.feature = 'marking')::int, (v_row.feature = 'tutor')::int,
            (v_row.feature in ('generation', 'validation'))::int, (v_row.feature in ('coach', 'report'))::int)
    on conflict (user_id, month) do update set
      ai_marked_count = usage_counters.ai_marked_count + (v_row.feature = 'marking')::int,
      tutor_count = usage_counters.tutor_count + (v_row.feature = 'tutor')::int,
      generated_count = usage_counters.generated_count + (v_row.feature in ('generation', 'validation'))::int,
      coach_count = usage_counters.coach_count + (v_row.feature in ('coach', 'report'))::int;
    v_used := ai_usage_count(v_row.user_id, v_row.feature, v_row.month);
  end if;
  return jsonb_build_object('ok', true, 'code', 'committed', 'used', v_used);
end;
$$;

/** Gives a reservation back without using quota. Idempotent; never undoes a commit. */
create or replace function public.release_ai_call(p_request_id uuid, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status from ai_reservations where id = p_request_id for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_status = 'committed' then return jsonb_build_object('ok', false, 'code', 'already_committed'); end if;
  if v_status = 'released' then return jsonb_build_object('ok', true, 'code', 'already_released'); end if;
  update ai_reservations set status = 'released', settled_at = clock_timestamp(), release_reason = left(p_reason, 200)
  where id = p_request_id;
  return jsonb_build_object('ok', true, 'code', 'released');
end;
$$;

/** Housekeeping: marks reservations that outlived their TTL as expired. They already stopped counting. */
create or replace function public.expire_ai_reservations()
returns int
language sql
security definer
set search_path = public
as $$
  with x as (
    update ai_reservations set status = 'expired', settled_at = clock_timestamp(), release_reason = 'ttl'
    where status = 'reserved' and expires_at < clock_timestamp()
    returning 1
  )
  select count(*)::int from x
$$;

-- ---------------------------------------------------------------- record_submission v2

-- Same first 15 parameters as before (so the current production app keeps working),
-- plus optional reservation and evidence parameters. Idempotent per reservation:
-- retrying with a reservation that was already committed returns the first result.
drop function if exists public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int);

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
  p_latency_ms int default null,
  p_reservation_id uuid default null,
  p_prompt_version text default null,
  p_rules jsonb default null,
  p_n8n_execution_id text default null,
  p_input_tokens int default null,
  p_output_tokens int default null,
  p_tokens_estimated boolean default null,
  p_actual_cost numeric default null,
  p_commercial_cost numeric default null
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
  v_res ai_reservations;
  v_commit jsonb;
begin
  -- Idempotent retry: this reservation was already turned into a submission.
  if p_reservation_id is not null then
    select * into v_res from ai_reservations where id = p_reservation_id for update;
    if not found then raise exception 'unknown reservation %', p_reservation_id; end if;
    if v_res.user_id is distinct from p_user_id then raise exception 'reservation belongs to another user'; end if;
    if v_res.status = 'committed' then
      return jsonb_build_object('submission_id', v_res.submission_id, 'xp_awarded', 0,
        'used', ai_usage_count(p_user_id, v_res.feature, v_res.month), 'duplicate', true);
    end if;
    if v_res.status = 'released' then raise exception 'reservation was released'; end if;
  end if;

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
    if p_reservation_id is not null then
      v_commit := commit_ai_call(p_reservation_id, v_sub_id);
      v_used := (v_commit ->> 'used')::int;
    else
      -- Legacy path (app versions before Phase 1A): count directly.
      insert into usage_counters (user_id, month, ai_marked_count) values (p_user_id, v_month, 1)
      on conflict (user_id, month) do update set ai_marked_count = usage_counters.ai_marked_count + 1
      returning ai_marked_count into v_used;
    end if;

    insert into ai_evaluation_logs (user_id, submission_id, status, model, tokens, estimated_cost, latency_ms,
      feature, reservation_id, prompt_version, verdict, rules, n8n_execution_id,
      input_tokens, output_tokens, tokens_estimated, actual_cost, commercial_cost_est)
    values (p_user_id, v_sub_id, 'success', p_model, p_tokens, coalesce(p_commercial_cost, p_cost), p_latency_ms,
      'marking', p_reservation_id, p_prompt_version, p_verdict, p_rules, p_n8n_execution_id,
      p_input_tokens, p_output_tokens, p_tokens_estimated, p_actual_cost, coalesce(p_commercial_cost, p_cost));
  end if;

  if p_verdict = 'unsure' then
    insert into review_queue (submission_id, reason)
    values (v_sub_id, 'Marked unsure by ' || p_source || ' (confidence ' || coalesce(p_confidence::text, 'n/a') || ')');
  end if;

  return jsonb_build_object('submission_id', v_sub_id, 'xp_awarded', v_xp, 'used', v_used);
end;
$$;

-- ---------------------------------------------------------------- privileges

revoke all on function public.ai_usage_count(uuid, text, date) from public, anon, authenticated;
revoke all on function public.reserve_ai_call(uuid, uuid, text, int, int, int, int) from public, anon, authenticated;
revoke all on function public.commit_ai_call(uuid, uuid) from public, anon, authenticated;
revoke all on function public.release_ai_call(uuid, text) from public, anon, authenticated;
revoke all on function public.expire_ai_reservations() from public, anon, authenticated;
revoke all on function public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int,
  uuid, text, jsonb, text, int, int, boolean, numeric, numeric) from public, anon, authenticated;

grant execute on function public.reserve_ai_call(uuid, uuid, text, int, int, int, int) to service_role;
grant execute on function public.commit_ai_call(uuid, uuid) to service_role;
grant execute on function public.release_ai_call(uuid, text) to service_role;
grant execute on function public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int,
  uuid, text, jsonb, text, int, int, boolean, numeric, numeric) to service_role;

-- Hourly housekeeping (pg_cron is already enabled by 20261205000003).
select cron.unschedule(jobid) from cron.job where jobname = 'expire-ai-reservations';
select cron.schedule('expire-ai-reservations', '23 * * * *', $$select public.expire_ai_reservations()$$);
