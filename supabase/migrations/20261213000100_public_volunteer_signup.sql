-- Public registrations are desk users, but can never choose an elevated role.
-- Supervisor access is assigned only by trusted project administration.
create or replace function public.create_desk_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, role)
  values (new.id, 'volunteer')
  on conflict (user_id) do nothing;
  return new;
end;
$$;
