-- Admin grade overrides. The original AI verdict and score are kept in grade_overrides alongside
-- the new ones, with who changed it, when and why. XP follows the existing rule (best verdict per
-- exercise, paid once): an upgrade pays only the difference not already paid; a downgrade never
-- takes XP away, so learners are never double-paid or charged.
create table if not exists public.grade_overrides (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.exercise_submissions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  original_verdict text not null,
  original_score int,
  new_verdict text not null check (new_verdict in ('correct', 'partly', 'incorrect', 'unsure')),
  new_score int check (new_score between 0 and 100),
  reason text not null check (char_length(reason) between 3 and 1000),
  xp_added int not null default 0,
  admin_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists grade_overrides_submission_idx on public.grade_overrides (submission_id, created_at desc);
alter table public.grade_overrides enable row level security;
revoke all on public.grade_overrides from anon, authenticated;
grant select on public.grade_overrides to authenticated;
drop policy if exists "grade overrides own or admin" on public.grade_overrides;
create policy "grade overrides own or admin" on public.grade_overrides for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create or replace function public.admin_override_grade(p_submission_id uuid, p_verdict text, p_score int, p_verdict_xp int, p_reason text, p_admin_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s exercise_submissions;
  v_paid int;
  v_add int;
  v_first_verdict text;
  v_first_score int;
begin
  if not exists (select 1 from profiles where id = p_admin_id and is_admin and not suspended) then
    raise exception 'not an admin';
  end if;
  select * into s from exercise_submissions where id = p_submission_id for update;
  if not found then raise exception 'unknown submission'; end if;
  -- the very first (AI or rule) verdict stays the "original" however many times it is overridden
  select original_verdict, original_score into v_first_verdict, v_first_score from grade_overrides where submission_id = p_submission_id order by created_at limit 1;
  select coalesce(sum(xp_awarded), 0) into v_paid from exercise_submissions where user_id = s.user_id and exercise_id = s.exercise_id;
  v_add := greatest(0, p_verdict_xp - v_paid);
  update exercise_submissions set verdict = p_verdict, score = p_score, xp_awarded = xp_awarded + v_add where id = s.id;
  if v_add > 0 then
    update user_statistics set total_xp = total_xp + v_add, updated_at = now() where user_id = s.user_id;
  end if;
  insert into grade_overrides (submission_id, user_id, original_verdict, original_score, new_verdict, new_score, reason, xp_added, admin_id)
  values (s.id, s.user_id, coalesce(v_first_verdict, s.verdict), coalesce(v_first_score, s.score), p_verdict, p_score, left(p_reason, 1000), v_add, p_admin_id);
  update review_queue set status = 'resolved', resolved_at = now(), resolved_by = p_admin_id, admin_verdict = p_verdict, admin_note = left(p_reason, 1000)
  where submission_id = s.id and status = 'open';
  insert into admin_audit_log (admin_id, action, target_type, target_id, details)
  values (p_admin_id, 'grade.override', 'submission', s.id::text, jsonb_build_object('from', s.verdict, 'to', p_verdict, 'xp_added', v_add, 'reason', left(p_reason, 300)));
  return jsonb_build_object('xp_added', v_add);
end;
$$;
revoke execute on function public.admin_override_grade(uuid, text, int, int, text, uuid) from public, anon, authenticated;
grant execute on function public.admin_override_grade(uuid, text, int, int, text, uuid) to service_role;
