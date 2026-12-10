-- Batch 3: practice activities for the Marketing Lab and Freelancing Lab (and cross-course work)
-- reuse practice_attempts / practice_xp; the Freelancing Lab gets contracts (client chat,
-- interview, negotiation, delivery, revisions, payment, review) and safety (scam listings).
-- All writes go through server routes with the service role; learners read their own rows.

alter table public.practice_attempts drop constraint if exists practice_attempts_lab_check;
alter table public.practice_attempts add constraint practice_attempts_lab_check check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross'));
alter table public.practice_xp drop constraint if exists practice_xp_lab_check;
alter table public.practice_xp add constraint practice_xp_lab_check check (lab in ('excel', 'canva', 'marketing', 'freelance', 'cross'));

alter table public.freelance_xp drop constraint if exists freelance_xp_kind_check;
alter table public.freelance_xp add constraint freelance_xp_kind_check check (kind in ('profile_complete', 'gig_published', 'proposal_submitted', 'proposal_quality', 'interview', 'contract_complete', 'five_star', 'safety_spot'));

create table if not exists public.freelance_contracts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  proposal_id uuid not null unique references public.freelance_proposals (id) on delete cascade,
  job_slug text not null check (job_slug ~ '^[a-z0-9-]{1,80}$'),
  stage text not null default 'chat' check (stage in ('chat', 'interview', 'negotiation', 'active', 'delivered', 'revision', 'completed', 'declined')),
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) <= 60000),
  rating numeric(2, 1) check (rating is null or rating between 1 and 5),
  earnings_usd numeric(10, 2) not null default 0 check (earnings_usd >= 0 and earnings_usd <= 100000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists freelance_contracts_user_idx on public.freelance_contracts (user_id, updated_at desc);

create table if not exists public.freelance_safety (
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_slug text not null check (job_slug ~ '^[a-z0-9-]{1,80}$'),
  action text not null check (action in ('reported', 'applied')),
  correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, job_slug)
);

do $$
declare t text;
begin
  foreach t in array array['freelance_contracts', 'freelance_safety'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists "%s own or admin select" on public.%I', t, t);
    execute format('create policy "%s own or admin select" on public.%I for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))', t, t);
  end loop;
end $$;

-- Batch 4: My Portfolio. Private by default; the learner can make it public at /p/<slug>.
-- Public pages are read on the server with the service role, and only when is_public is true.
create table if not exists public.portfolios (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  is_public boolean not null default false,
  headline text not null default '' check (char_length(headline) <= 120),
  bio text not null default '' check (char_length(bio) <= 600),
  hidden text[] not null default '{}' check (cardinality(hidden) <= 100),
  updated_at timestamptz not null default now()
);
alter table public.portfolios enable row level security;
revoke all on public.portfolios from anon, authenticated;
grant select on public.portfolios to authenticated;
drop policy if exists "portfolios own or admin select" on public.portfolios;
create policy "portfolios own or admin select" on public.portfolios for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));
