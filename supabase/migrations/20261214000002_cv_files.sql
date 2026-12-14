-- CV upload: one private CV per learner (PDF or DOCX, max 5 MB) in a private Storage bucket.
-- Files are reached only through short-lived signed URLs created by the server after checking
-- ownership. No storage.objects policies are added for learners, so the bucket is never listed or
-- read directly. CV contents are never sent to the AI model.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 5242880, array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.cv_files (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  path text not null check (char_length(path) <= 200),
  file_name text not null check (char_length(file_name) between 1 and 120),
  mime text not null check (mime in ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  size_bytes int not null check (size_bytes > 0 and size_bytes <= 5242880),
  shared boolean not null default false,
  uploaded_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cv_files enable row level security;
revoke all on public.cv_files from anon, authenticated;
grant select on public.cv_files to authenticated;
drop policy if exists "cv_files own select" on public.cv_files;
create policy "cv_files own select" on public.cv_files for select to authenticated using (user_id = (select auth.uid()));
-- writes go through /api/cv (service role) so the file is validated before a row exists
