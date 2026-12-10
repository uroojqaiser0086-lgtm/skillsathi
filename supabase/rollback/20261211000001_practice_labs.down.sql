-- Rollback for 20261211000001_practice_labs.sql: restores the previous weekly league and drops
-- the practice-lab tables and function. XP already added to user_statistics stays.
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
drop function if exists public.record_practice_attempt(uuid, text, text, int, int, boolean, jsonb, jsonb, text, int);
drop table if exists public.practice_xp;
drop table if exists public.practice_attempts;
