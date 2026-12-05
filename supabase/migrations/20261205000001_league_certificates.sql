-- Weekly leaderboard, course certificates, and estimated AI cost backfill.

-- ---------------------------------------------------------------- weekly leaderboard
-- XP earned this week (Monday 00:00 Pakistan time onwards). Returns the top 20
-- plus the caller if they are outside it. Only first name + last initial is shown.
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
  totals as (
    select s.user_id, sum(s.xp_awarded)::int as xp
    from exercise_submissions s, wk
    where s.created_at >= wk.start_at
    group by s.user_id
    having sum(s.xp_awarded) > 0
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

-- ---------------------------------------------------------------- certificates
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  full_name text not null,
  score int check (score between 0 and 100),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);
alter table public.certificates enable row level security;
revoke all on public.certificates from anon, authenticated;
grant select on public.certificates to authenticated;
drop policy if exists "certificates select own" on public.certificates;
create policy "certificates select own" on public.certificates for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Issues (or returns the existing) certificate when every lesson in the course is completed.
create or replace function public.issue_certificate(p_course_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_total int;
  v_done int;
  v_score int;
  v_name text;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select count(*) into v_total
  from lessons l join modules m on m.id = l.module_id
  where m.course_id = p_course_id;
  select count(*), round(avg(up.score)) into v_done, v_score
  from user_progress up
  join lessons l on l.id = up.lesson_id
  join modules m on m.id = l.module_id
  where up.user_id = v_uid and up.status = 'completed' and m.course_id = p_course_id;
  if v_total = 0 or v_done < v_total then
    raise exception 'Finish every lesson in this course first (% of % done).', v_done, v_total using errcode = 'P0001';
  end if;
  select coalesce(nullif(trim(full_name), ''), 'SkillSathi learner') into v_name from profiles where id = v_uid;
  insert into certificates (user_id, course_id, full_name, score)
  values (v_uid, p_course_id, v_name, v_score)
  on conflict (user_id, course_id) do update set score = greatest(certificates.score, excluded.score)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.issue_certificate(uuid) from public, anon;
grant execute on function public.issue_certificate(uuid) to authenticated;

-- Public lookup used by the shareable certificate page (anyone with the link).
create or replace function public.get_certificate(p_id uuid)
returns table (id uuid, full_name text, course_name jsonb, course_slug text, score int, lessons int, issued_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.full_name, co.name, co.slug, c.score,
         (select count(*)::int from lessons l join modules m on m.id = l.module_id where m.course_id = co.id),
         c.issued_at
  from certificates c join courses co on co.id = c.course_id
  where c.id = p_id;
$$;
revoke all on function public.get_certificate(uuid) from public;
grant execute on function public.get_certificate(uuid) to anon, authenticated;

-- ---------------------------------------------------------------- AI cost backfill
-- Earlier successful AI calls were logged without tokens or cost because the n8n
-- workflow did not return them. Fill in the same estimate the app now uses
-- (~4 characters per token, USD 0.60 per million tokens, 2,400-char prompt).
update public.ai_evaluation_logs l
set model = coalesce(l.model, 'n8n-llm'),
    tokens = coalesce(l.tokens, ceil((2400 + char_length(s.submitted_answer) + char_length(s.feedback::text) + 120) / 4.0)::int),
    estimated_cost = coalesce(l.estimated_cost,
      round(ceil((2400 + char_length(s.submitted_answer) + char_length(s.feedback::text) + 120) / 4.0) * 0.6 / 1000000, 6))
from public.exercise_submissions s
where s.id = l.submission_id and l.status = 'success' and (l.tokens is null or l.estimated_cost is null);
