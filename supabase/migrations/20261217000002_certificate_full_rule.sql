-- Certificate rule, server-side (approved 17 Dec 2026). Moves the certificate rule fully server-side.
-- 1. Records which rule each certificate was issued under, so wording never depends on a date.
-- 2. Existing rows are marked 'practice' (they only needed the graded practice). No row is deleted,
--    no score or date changes.
-- 3. Learners can no longer call issue_certificate directly (which skips the Learn-lesson check);
--    the app's /api/certificate/issue route calls issue_certificate_for with the service role after
--    checking the Learn lessons.
alter table public.certificates add column if not exists rule text not null default 'practice' check (rule in ('practice', 'full'));

create or replace function public.issue_certificate_for(p_user uuid, p_course_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_total int; v_done int; v_score int; v_name text; v_id uuid;
begin
  select count(*) into v_total from lessons l join modules m on m.id = l.module_id where m.course_id = p_course_id;
  select count(*), round(avg(up.score)) into v_done, v_score from user_progress up
    join lessons l on l.id = up.lesson_id join modules m on m.id = l.module_id
    where up.user_id = p_user and up.status = 'completed' and m.course_id = p_course_id;
  if v_total = 0 or v_done < v_total then
    raise exception 'Pass all the graded practice first (% of % done).', v_done, v_total using errcode = 'P0001';
  end if;
  select coalesce(nullif(trim(full_name), ''), 'SkillSathi learner') into v_name from profiles where id = p_user;
  insert into certificates (user_id, course_id, full_name, score, rule)
  values (p_user, p_course_id, v_name, v_score, 'full')
  on conflict (user_id, course_id) do update set score = greatest(certificates.score, excluded.score), rule = 'full'
  returning id into v_id;
  return v_id;
end; $$;
revoke all on function public.issue_certificate_for(uuid, uuid) from public, anon, authenticated;
grant execute on function public.issue_certificate_for(uuid, uuid) to service_role;
revoke execute on function public.issue_certificate(uuid) from authenticated;

-- get_certificate also returns the rule, so the page, PDF and share text use the stored rule.
drop function if exists public.get_certificate(uuid);
create function public.get_certificate(p_id uuid)
returns table(id uuid, full_name text, course_name jsonb, course_slug text, score integer, lessons integer, issued_at timestamptz, share_text jsonb, rule text)
language sql stable security definer set search_path = public as $$
  select c.id, c.full_name, co.name, co.slug, c.score,
         (select count(*)::int from lessons l join modules m on m.id = l.module_id where m.course_id = co.id),
         c.issued_at, c.share_text, c.rule
  from certificates c join courses co on co.id = c.course_id
  where c.id = p_id;
$$;
revoke all on function public.get_certificate(uuid) from public;
grant execute on function public.get_certificate(uuid) to anon, authenticated, service_role;
