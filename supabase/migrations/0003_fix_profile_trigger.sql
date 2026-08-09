-- Re-create the auto-profile trigger defensively. An existing user's
-- profile row went missing (likely signed up before 0001 was applied) —
-- this ensures future signups always get one, and is safe to re-run.

drop trigger if exists on_auth_user_created on auth.users;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
