-- ROLLBACK for 20261206000001_phase1a_reliability.sql. NOT a migration: run by hand only
-- if Phase 1A must be removed from a database completely.
--
-- Usually NOT needed: the pre-1A app works unchanged against the migrated database
-- (record_submission keeps its original 15 parameters; tested). A normal rollback is
-- just "redeploy the previous Vercel deployment". Use this script only to remove the
-- schema itself. It deletes the reservation history and the Phase 1A evidence columns.

begin;

select cron.unschedule(jobid) from cron.job where jobname = 'expire-ai-reservations';

drop function if exists public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int,
  uuid, text, jsonb, text, int, int, boolean, numeric, numeric);
drop function if exists public.reserve_ai_call(uuid, uuid, text, int, int, int, int);
drop function if exists public.commit_ai_call(uuid, uuid);
drop function if exists public.release_ai_call(uuid, text);
drop function if exists public.expire_ai_reservations();
drop function if exists public.ai_usage_count(uuid, text, date);
drop table if exists public.ai_reservations;

-- Original record_submission (from 20261104000001_schema.sql), restored exactly.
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

revoke all on function public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int) from public, anon, authenticated;
grant execute on function public.record_submission(uuid, uuid, text, text, int, int, jsonb, jsonb, numeric, text, boolean, text, int, numeric, int) to service_role;

revoke update (admin_verdict, admin_note) on public.review_queue from authenticated;
alter table public.review_queue drop column if exists admin_note, drop column if exists admin_verdict, drop column if exists kind;
alter table public.ai_evaluation_logs
  drop column if exists commercial_cost_est, drop column if exists actual_cost, drop column if exists tokens_estimated,
  drop column if exists output_tokens, drop column if exists input_tokens, drop column if exists n8n_execution_id,
  drop column if exists rules, drop column if exists verdict, drop column if exists prompt_version,
  drop column if exists reservation_id, drop column if exists feature;
drop index if exists public.ai_logs_created_idx;
alter table public.usage_counters drop column if exists coach_count, drop column if exists generated_count, drop column if exists tutor_count;
-- The six foreign-key indexes are kept: they only speed up queries and the old app benefits too.

commit;
