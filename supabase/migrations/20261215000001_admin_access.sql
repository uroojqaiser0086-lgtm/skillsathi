-- Admin access managed by email from the admin console.
-- * admin_invites: an email granted admin before that person has an account. When their profile is
--   created (after email verification) a trigger makes them an admin and removes the invite.
-- * guard_last_admin: the database refuses to remove or delete the last active admin.
-- * is_admin(): a suspended admin no longer passes admin checks in row-level security.
-- Writes happen only through server actions that re-check admin rights (service role); learners
-- can't write any of this.

create table if not exists public.admin_invites (
  email text primary key check (email = lower(email) and char_length(email) between 3 and 254 and email like '%_@_%'),
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.admin_invites enable row level security;
revoke all on public.admin_invites from anon, authenticated;
grant select on public.admin_invites to authenticated;
drop policy if exists "admin invites admin select" on public.admin_invites;
create policy "admin invites admin select" on public.admin_invites for select to authenticated using ((select public.is_admin()));

create or replace function public.apply_admin_invite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null and exists (select 1 from public.admin_invites i where i.email = lower(new.email)) then
    new.is_admin := true;
    delete from public.admin_invites where email = lower(new.email);
    insert into public.admin_audit_log (admin_id, action, target_type, target_id, details)
    values (null, 'admin.invite_applied', 'user', new.id::text, jsonb_build_object('email', lower(new.email)));
  end if;
  return new;
end;
$$;
revoke execute on function public.apply_admin_invite() from public, anon, authenticated;
drop trigger if exists profiles_apply_admin_invite on public.profiles;
create trigger profiles_apply_admin_invite before insert on public.profiles for each row execute function public.apply_admin_invite();

create or replace function public.guard_last_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.is_admin and not old.suspended
     and (tg_op = 'DELETE' or not new.is_admin or new.suspended)
     and not exists (select 1 from public.profiles p where p.is_admin and not p.suspended and p.id <> old.id) then
    raise exception 'SkillSathi needs at least one active admin' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
revoke execute on function public.guard_last_admin() from public, anon, authenticated;
drop trigger if exists profiles_guard_last_admin on public.profiles;
create trigger profiles_guard_last_admin before update of is_admin, suspended or delete on public.profiles for each row execute function public.guard_last_admin();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin and not p.suspended from public.profiles p where p.id = auth.uid()), false);
$$;
