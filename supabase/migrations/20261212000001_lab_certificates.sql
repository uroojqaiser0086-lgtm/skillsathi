-- Capstone certificates: issued by the server (service role) the first time a learner passes a
-- lab capstone (Excel, Design Studio, Marketing Studio, Build a Business). Learners read their own;
-- the public certificate page reads one by id on the server.
create table if not exists public.lab_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lab text not null check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross')),
  exercise_id text not null check (exercise_id ~ '^[a-z0-9-]{1,60}$'),
  full_name text not null check (char_length(full_name) between 1 and 120),
  score int not null check (score between 0 and 100),
  issued_at timestamptz not null default now(),
  unique (user_id, lab)
);
alter table public.lab_certificates enable row level security;
revoke all on public.lab_certificates from anon, authenticated;
grant select on public.lab_certificates to authenticated;
drop policy if exists "lab_certificates own or admin select" on public.lab_certificates;
create policy "lab_certificates own or admin select" on public.lab_certificates for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
