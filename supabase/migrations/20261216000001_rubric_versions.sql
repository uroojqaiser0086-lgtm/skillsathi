-- Rubric versions for rule-marked written questions. Editing a rubric in the admin console saves a
-- new version and makes it current; old versions are kept, and each submission records the version
-- it was marked with (in its feedback), so changes never silently alter past assessments.
create table if not exists public.rubric_versions (
  id bigserial primary key,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  version int not null check (version > 0),
  criteria jsonb not null,
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (exercise_id, version)
);
alter table public.rubric_versions enable row level security;
revoke all on public.rubric_versions from anon, authenticated;
grant select on public.rubric_versions to authenticated;
drop policy if exists "rubric versions admin read" on public.rubric_versions;
create policy "rubric versions admin read" on public.rubric_versions for select to authenticated using ((select public.is_admin()));

-- Saves a new version (keeping the current criteria as version 1 the first time) and makes it current.
create or replace function public.admin_save_rubric(p_exercise_id uuid, p_criteria jsonb, p_note text, p_admin_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_next int;
  v_cur jsonb;
begin
  if not exists (select 1 from profiles where id = p_admin_id and is_admin and not suspended) then
    raise exception 'not an admin';
  end if;
  select evaluation_criteria into v_cur from exercises where id = p_exercise_id for update;
  if not found then raise exception 'unknown exercise'; end if;
  if not exists (select 1 from rubric_versions where exercise_id = p_exercise_id) and v_cur is not null then
    insert into rubric_versions (exercise_id, version, criteria, note, created_by) values (p_exercise_id, 1, v_cur, 'Original rubric', null);
  end if;
  select coalesce(max(version), 0) + 1 into v_next from rubric_versions where exercise_id = p_exercise_id;
  insert into rubric_versions (exercise_id, version, criteria, note, created_by) values (p_exercise_id, v_next, p_criteria || jsonb_build_object('version', v_next), left(p_note, 500), p_admin_id);
  update exercises set evaluation_criteria = p_criteria || jsonb_build_object('version', v_next) where id = p_exercise_id;
  insert into admin_audit_log (admin_id, action, target_type, target_id, details)
  values (p_admin_id, 'rubric.save', 'exercise', p_exercise_id::text, jsonb_build_object('version', v_next, 'note', left(p_note, 300)));
  return v_next;
end;
$$;
revoke execute on function public.admin_save_rubric(uuid, jsonb, text, uuid) from public, anon, authenticated;
grant execute on function public.admin_save_rubric(uuid, jsonb, text, uuid) to service_role;
