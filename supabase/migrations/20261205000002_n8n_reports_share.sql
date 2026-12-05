-- Weekly admin reports written by the n8n "Weekly report" workflow, and
-- AI-written share captions for certificates from the n8n "Certificate post" workflow.

create table if not exists public.admin_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  period_start timestamptz not null,
  period_end timestamptz not null,
  stats jsonb not null,
  summary text not null,
  source text not null default 'n8n'
);
alter table public.admin_reports enable row level security;
revoke all on public.admin_reports from anon, authenticated;
grant select on public.admin_reports to authenticated;
drop policy if exists "admin_reports admins read" on public.admin_reports;
create policy "admin_reports admins read" on public.admin_reports for select to authenticated
  using ((select public.is_admin()));

alter table public.certificates add column if not exists share_text jsonb;

drop function if exists public.get_certificate(uuid);
create function public.get_certificate(p_id uuid)
returns table (id uuid, full_name text, course_name jsonb, course_slug text, score int, lessons int, issued_at timestamptz, share_text jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.full_name, co.name, co.slug, c.score,
         (select count(*)::int from lessons l join modules m on m.id = l.module_id where m.course_id = co.id),
         c.issued_at, c.share_text
  from certificates c join courses co on co.id = c.course_id
  where c.id = p_id;
$$;
revoke all on function public.get_certificate(uuid) from public;
grant execute on function public.get_certificate(uuid) to anon, authenticated;
