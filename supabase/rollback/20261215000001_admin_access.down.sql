create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;
drop trigger if exists profiles_guard_last_admin on public.profiles;
drop function if exists public.guard_last_admin();
drop trigger if exists profiles_apply_admin_invite on public.profiles;
drop function if exists public.apply_admin_invite();
drop table if exists public.admin_invites;
