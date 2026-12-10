-- Rollback for 20261211000002_labs_phase3.sql
drop table if exists public.portfolios;
drop table if exists public.freelance_safety;
drop table if exists public.freelance_contracts;
delete from public.freelance_xp where kind in ('interview', 'contract_complete', 'five_star', 'safety_spot');
alter table public.freelance_xp drop constraint if exists freelance_xp_kind_check;
alter table public.freelance_xp add constraint freelance_xp_kind_check check (kind in ('profile_complete', 'gig_published', 'proposal_submitted', 'proposal_quality'));
delete from public.practice_xp where lab not in ('excel', 'canva');
delete from public.practice_attempts where lab not in ('excel', 'canva');
alter table public.practice_attempts drop constraint if exists practice_attempts_lab_check;
alter table public.practice_attempts add constraint practice_attempts_lab_check check (lab in ('excel', 'canva'));
alter table public.practice_xp drop constraint if exists practice_xp_lab_check;
alter table public.practice_xp add constraint practice_xp_lab_check check (lab in ('excel', 'canva'));
