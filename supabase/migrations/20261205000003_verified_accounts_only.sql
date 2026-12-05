-- Only verified emails become SkillSathi accounts.
-- 1. The profile and statistics rows are created when the email is confirmed, not at sign-up.
--    (With "Confirm email" off, Supabase confirms at sign-up, so this still runs straight away.)
-- 2. Sign-ups that never verify are deleted after 24 hours.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is null then
    return new; -- not verified yet: no SkillSathi account
  end if;
  insert into public.profiles (id, full_name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), new.email)
  on conflict (id) do nothing;
  insert into public.user_statistics (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

-- Same function, fired when an existing sign-up confirms its email.
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_new_user();

-- Remove sign-ups that never entered their code.
create or replace function public.delete_unverified_signups()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  delete from auth.users
  where email_confirmed_at is null
    and created_at < now() - interval '24 hours';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.delete_unverified_signups() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'delete-unverified-signups';
select cron.schedule('delete-unverified-signups', '17 * * * *', $$select public.delete_unverified_signups()$$);
