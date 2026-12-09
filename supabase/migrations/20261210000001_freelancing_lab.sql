-- Freelancing Lab (Fiverr and Upwork simulation).
-- Everything is fictional and simulated: no real platform accounts, clients or payments.
-- All writes go through server routes (/api/freelance/*) using the service role, which clean
-- and size-limit the data and recompute scores, so a learner can't fake a score or XP.
-- Learners can read their own rows.
--
-- Built to grow: later Lab features (client chat, interviews, negotiation, projects, earnings,
-- reviews) attach to proposals and gigs through freelance_messages and new tables keyed on
-- the same ids.

-- ---------------------------------------------------------------- profile
create table if not exists public.freelance_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  profile jsonb not null check (pg_column_size(profile) <= 30000),
  completeness int not null default 0 check (completeness between 0 and 100),
  quality int not null default 0 check (quality between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- gigs
create table if not exists public.freelance_gigs (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'published', 'paused')),
  gig jsonb not null check (pg_column_size(gig) <= 30000),
  score int not null default 0 check (score between 0 and 100),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists freelance_gigs_user_idx on public.freelance_gigs (user_id, updated_at desc);

-- ---------------------------------------------------------------- saved jobs
create table if not exists public.freelance_saved_jobs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_slug text not null check (job_slug ~ '^[a-z0-9-]{1,80}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, job_slug)
);

-- ---------------------------------------------------------------- proposals
create table if not exists public.freelance_proposals (
  id uuid primary key,                       -- request id from the app (a repeat is safe)
  user_id uuid not null references public.profiles (id) on delete cascade,
  job_slug text not null check (job_slug ~ '^[a-z0-9-]{1,80}$'),
  status text not null default 'submitted' check (status in ('submitted', 'withdrawn')),
  proposal jsonb not null check (pg_column_size(proposal) <= 20000),
  report jsonb not null check (pg_column_size(report) <= 20000),
  score int not null check (score between 0 and 100),
  outcome text not null check (outcome in ('interested', 'more_info', 'shortlisted', 'rejected')),
  outcome_detail jsonb not null default '{}'::jsonb check (pg_column_size(outcome_detail) <= 8000),
  reveal_at timestamptz not null,            -- when the simulated client "replies"
  ai_feedback text check (char_length(ai_feedback) <= 6000),
  xp_awarded int not null default 0 check (xp_awarded >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists freelance_proposals_user_idx on public.freelance_proposals (user_id, created_at desc);
-- One live proposal per job, like the real platforms (withdraw to apply again).
create unique index if not exists freelance_proposals_one_live on public.freelance_proposals (user_id, job_slug) where status = 'submitted';

-- ---------------------------------------------------------------- messages (client replies now; chat threads later)
create table if not exists public.freelance_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  proposal_id uuid references public.freelance_proposals (id) on delete cascade,
  gig_id uuid references public.freelance_gigs (id) on delete cascade,
  sender text not null check (sender in ('client', 'freelancer', 'system')),
  body text not null check (char_length(body) between 1 and 4000),
  visible_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists freelance_messages_user_idx on public.freelance_messages (user_id, visible_at desc);
create index if not exists freelance_messages_proposal_idx on public.freelance_messages (proposal_id);

-- ---------------------------------------------------------------- XP ledger (each milestone pays once)
create table if not exists public.freelance_xp (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('profile_complete', 'gig_published', 'proposal_submitted', 'proposal_quality')),
  ref text not null check (ref ~ '^[a-z0-9-]{1,80}$'),
  xp int not null check (xp between 0 and 100),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
create index if not exists freelance_xp_created_idx on public.freelance_xp (created_at desc);

-- ---------------------------------------------------------------- RLS: read own (or admin); no direct writes
do $$
declare t text;
begin
  foreach t in array array['freelance_profiles', 'freelance_gigs', 'freelance_saved_jobs', 'freelance_proposals', 'freelance_messages', 'freelance_xp'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists "%s own or admin select" on public.%I', t, t);
    execute format('create policy "%s own or admin select" on public.%I for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()))', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------- XP + streak (shared helper, server only)
create or replace function public.freelance_add_xp(p_user_id uuid, p_kind text, p_ref text, p_xp int)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Karachi')::date;
  v_last date;
  v_streak int;
  v_rows int;
begin
  if p_xp <= 0 then return 0; end if;
  if p_kind = 'gig_published' and (select count(*) from freelance_xp where user_id = p_user_id and kind = 'gig_published') >= 3 then
    return 0;
  end if;
  insert into freelance_xp (user_id, kind, ref, xp) values (p_user_id, p_kind, p_ref, p_xp) on conflict do nothing;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return 0; end if;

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
    set total_xp = total_xp + p_xp,
        current_streak = v_streak,
        longest_streak = greatest(longest_streak, v_streak),
        last_active_date = v_today,
        updated_at = now()
  where user_id = p_user_id;
  return p_xp;
end;
$$;
revoke all on function public.freelance_add_xp(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.freelance_add_xp(uuid, text, text, int) to service_role;

/** Awards a milestone once (server only). Locks per learner so two requests can't double-pay. */
create or replace function public.award_freelance_xp(p_user_id uuid, p_kind text, p_ref text, p_xp int)
returns int
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_xp < 0 or p_xp > 100 then raise exception 'xp out of range'; end if;
  perform pg_advisory_xact_lock(hashtext('fl:' || p_user_id::text));
  return public.freelance_add_xp(p_user_id, p_kind, p_ref, p_xp);
end;
$$;
revoke all on function public.award_freelance_xp(uuid, text, text, int) from public, anon, authenticated;
grant execute on function public.award_freelance_xp(uuid, text, text, int) to service_role;

/**
 * Saves a submitted proposal, the simulated client reply (shown after reveal_at) and XP,
 * in one transaction (server only). Returns { proposal_id, xp_awarded, duplicate, already_applied }.
 */
create or replace function public.record_freelance_proposal(
  p_request_id uuid,
  p_user_id uuid,
  p_job_slug text,
  p_proposal jsonb,
  p_report jsonb,
  p_score int,
  p_outcome text,
  p_outcome_detail jsonb,
  p_reveal_seconds int,
  p_client_message text,
  p_xp_base int,
  p_xp_bonus int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing freelance_proposals;
  v_reveal timestamptz := now() + make_interval(secs => greatest(0, least(p_reveal_seconds, 600)));
  v_xp int := 0;
begin
  if p_xp_base < 0 or p_xp_base > 50 or p_xp_bonus < 0 or p_xp_bonus > 50 then raise exception 'xp out of range'; end if;
  perform pg_advisory_xact_lock(hashtext('fl:' || p_user_id::text));

  select * into v_existing from freelance_proposals where id = p_request_id;
  if found then
    if v_existing.user_id <> p_user_id then raise exception 'request id belongs to another user'; end if;
    return jsonb_build_object('proposal_id', v_existing.id, 'xp_awarded', v_existing.xp_awarded, 'duplicate', true, 'already_applied', false);
  end if;
  if exists (select 1 from freelance_proposals where user_id = p_user_id and job_slug = p_job_slug and status = 'submitted') then
    return jsonb_build_object('proposal_id', null, 'xp_awarded', 0, 'duplicate', false, 'already_applied', true);
  end if;

  insert into freelance_proposals (id, user_id, job_slug, proposal, report, score, outcome, outcome_detail, reveal_at)
  values (p_request_id, p_user_id, p_job_slug, p_proposal, p_report, p_score, p_outcome, p_outcome_detail, v_reveal);

  insert into freelance_messages (user_id, proposal_id, sender, body, visible_at)
  values (p_user_id, p_request_id, 'client', p_client_message, v_reveal);

  v_xp := public.freelance_add_xp(p_user_id, 'proposal_submitted', p_job_slug, p_xp_base)
        + public.freelance_add_xp(p_user_id, 'proposal_quality', p_job_slug, p_xp_bonus);
  update freelance_proposals set xp_awarded = v_xp where id = p_request_id;

  return jsonb_build_object('proposal_id', p_request_id, 'xp_awarded', v_xp, 'duplicate', false, 'already_applied', false);
end;
$$;
revoke all on function public.record_freelance_proposal(uuid, uuid, text, jsonb, jsonb, int, text, jsonb, int, text, int, int) from public, anon, authenticated;
grant execute on function public.record_freelance_proposal(uuid, uuid, text, jsonb, jsonb, int, text, jsonb, int, text, int, int) to service_role;

-- ---------------------------------------------------------------- weekly league counts Freelancing Lab XP too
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
