-- Announcements v2 (17 Dec 2026): priority, draft/published/archived status, edit time, and a
-- per-learner read/dismiss record, so admin announcements reach learners and their state is
-- kept across devices. Existing announcements stay as they are (published, normal priority).

alter table public.announcements
  add column if not exists priority text not null default 'normal' check (priority in ('normal', 'important')),
  add column if not exists status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  add column if not exists updated_at timestamptz not null default now();

-- Learners see only published, switched-on announcements inside their date window. Admins see all.
drop policy if exists "announcements read live or admin" on public.announcements;
create policy "announcements read live or admin" on public.announcements for select to authenticated
  using (
    (status = 'published' and active and starts_at <= now() and (ends_at is null or ends_at > now()))
    or (select public.is_admin())
  );

create index if not exists announcements_live_idx on public.announcements (status, starts_at desc);

-- One row per learner per announcement they have read or dismissed.
create table if not exists public.announcement_reads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  announcement_id uuid not null references public.announcements (id) on delete cascade,
  read_at timestamptz not null default now(),
  dismissed_at timestamptz,
  primary key (user_id, announcement_id)
);
alter table public.announcement_reads enable row level security;
revoke all on public.announcement_reads from anon, authenticated;
grant select, insert, update on public.announcement_reads to authenticated;

drop policy if exists "announcement reads own select" on public.announcement_reads;
create policy "announcement reads own select" on public.announcement_reads for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "announcement reads own insert" on public.announcement_reads;
create policy "announcement reads own insert" on public.announcement_reads for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "announcement reads own update" on public.announcement_reads;
create policy "announcement reads own update" on public.announcement_reads for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
