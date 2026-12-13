create type public.desk_role as enum ('volunteer', 'supervisor');
create type public.family_status as enum ('eligible', 'review', 'not_eligible');
create type public.ration_item as enum ('flour', 'rice', 'sugar', 'oil', 'daal');

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.desk_role not null default 'volunteer',
  created_at timestamptz not null default now()
);

create function public.create_desk_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.invited_at is not null then
    insert into public.profiles (user_id, role) values (new.id, 'volunteer');
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created_create_desk_profile
  after insert on auth.users
  for each row execute procedure public.create_desk_profile();

create function public.current_desk_role()
returns public.desk_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where user_id = (select auth.uid());
$$;

create function public.is_desk_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where user_id = (select auth.uid()));
$$;

create function public.is_desk_supervisor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where user_id = (select auth.uid()) and role = 'supervisor'
  );
$$;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  cnic text not null unique check (cnic ~ '^[0-9]{5}-[0-9]{7}-[0-9]$'),
  phone text not null check (phone ~ '^03[0-9]{9}$'),
  area text not null check (area in ('Naya Nazimabad', 'Orangi', 'Korangi', 'Lyari', 'Malir')),
  members integer not null check (members between 1 and 20),
  income integer not null check (income >= 0),
  status public.family_status not null,
  created_at timestamptz not null default now()
);

create table public.inventory (
  item public.ration_item primary key,
  unit text not null check (unit in ('kg', 'litres')),
  quantity integer not null default 0 check (quantity >= 0),
  total_received integer not null default 0 check (total_received >= quantity),
  updated_at timestamptz not null default now()
);

insert into public.inventory (item, unit) values
  ('flour', 'kg'), ('rice', 'kg'), ('sugar', 'kg'), ('oil', 'litres'), ('daal', 'kg');

create table public.desk_counters (
  singleton boolean primary key default true check (singleton),
  last_slip_number bigint not null default 0 check (last_slip_number >= 0)
);

insert into public.desk_counters (singleton, last_slip_number) values (true, 0);

create table public.ration_distributions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id),
  distributed_on date not null,
  slip_number bigint not null unique,
  slip text not null unique,
  package_size text not null check (package_size in ('Small', 'Large')),
  created_by uuid not null references public.profiles(user_id),
  created_at timestamptz not null default now()
);

create index ration_distributions_family_date_idx
  on public.ration_distributions (family_id, distributed_on desc);

create table public.ration_items (
  distribution_id uuid not null references public.ration_distributions(id) on delete cascade,
  item public.ration_item not null,
  quantity integer not null check (quantity > 0),
  primary key (distribution_id, item)
);

create table public.stock_receipts (
  id uuid primary key default gen_random_uuid(),
  item public.ration_item not null,
  quantity integer not null check (quantity > 0),
  received_by uuid not null references public.profiles(user_id),
  received_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.inventory enable row level security;
alter table public.desk_counters enable row level security;
alter table public.ration_distributions enable row level security;
alter table public.ration_items enable row level security;
alter table public.stock_receipts enable row level security;

revoke all on public.profiles, public.families, public.inventory, public.desk_counters,
  public.ration_distributions, public.ration_items, public.stock_receipts from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles, public.families, public.inventory,
  public.ration_distributions, public.ration_items, public.stock_receipts to authenticated;

create policy "Users can read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Desk users can read families" on public.families
  for select to authenticated using ((select public.is_desk_user()));
create policy "Desk users can read inventory" on public.inventory
  for select to authenticated using ((select public.is_desk_user()));
create policy "Desk users can read distributions" on public.ration_distributions
  for select to authenticated using ((select public.is_desk_user()));
create policy "Desk users can read ration items" on public.ration_items
  for select to authenticated using ((select public.is_desk_user()));
create policy "Desk users can read stock receipts" on public.stock_receipts
  for select to authenticated using ((select public.is_desk_user()));

create function public.register_family(
  p_name text,
  p_cnic text,
  p_phone text,
  p_area text,
  p_members integer,
  p_income integer,
  p_status public.family_status
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_desk_user() then raise exception 'Sign in with an authorized desk account.'; end if;
  insert into public.families (name, cnic, phone, area, members, income, status)
    values (p_name, p_cnic, p_phone, p_area, p_members, p_income, p_status);
  return jsonb_build_object('ok', true, 'status', p_status);
exception when unique_violation then
  raise exception 'A family with this CNIC is already registered.';
end;
$$;

create function public.add_stock(p_item text, p_quantity integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.ration_item;
begin
  if not public.is_desk_user() then raise exception 'Sign in with an authorized desk account.'; end if;
  v_item := p_item::public.ration_item;
  update public.inventory set quantity = quantity + p_quantity,
    total_received = total_received + p_quantity, updated_at = now()
    where item = v_item;
  insert into public.stock_receipts (item, quantity, received_by) values (v_item, p_quantity, auth.uid());
  return jsonb_build_object('ok', true);
end;
$$;

create function public.resolve_family_review(p_family_id uuid, p_status text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.family_status;
begin
  if not public.is_desk_supervisor() then raise exception 'Only a supervisor can resolve a review case.'; end if;
  if p_status is null or p_status not in ('eligible', 'not_eligible') then raise exception 'Choose Eligible or Not eligible.'; end if;
  update public.families set status = p_status::public.family_status
    where id = p_family_id and status = 'review'
    returning status into v_status;
  if not found then raise exception 'This family is not awaiting review.'; end if;
  return v_status::text;
end;
$$;

create function public.record_distribution(
  p_cnic text,
  p_date date,
  p_package jsonb,
  p_package_size text,
  p_expected_stock jsonb,
  p_expected_last_date date,
  p_expected_slip_number bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_family_id uuid;
  v_last_date date;
  v_item public.ration_item;
  v_required integer;
  v_available integer;
  v_expected_quantity integer;
  v_sequence bigint;
  v_slip text;
  v_distribution_id uuid;
begin
  if not public.is_desk_user() then raise exception 'Sign in with an authorized desk account.'; end if;
  select id into v_family_id from public.families where cnic = p_cnic for update;
  if not found then raise exception 'This family is not registered.'; end if;
  perform i.item from public.inventory as i order by i.item for update;

  for v_item in select unnest(enum_range(null::public.ration_item)) loop
    v_expected_quantity := nullif(p_expected_stock ->> v_item::text, '')::integer;
    select quantity into v_available from public.inventory where item = v_item;
    if v_expected_quantity is null or v_available <> v_expected_quantity then raise exception 'DESK_STATE_CHANGED'; end if;
    v_required := nullif(p_package ->> v_item::text, '')::integer;
    if v_required is null or v_required <= 0 or v_available < v_required then raise exception 'DESK_STATE_CHANGED'; end if;
  end loop;

  select max(distributed_on) into v_last_date from public.ration_distributions where family_id = v_family_id;
  if v_last_date is distinct from p_expected_last_date then raise exception 'DESK_STATE_CHANGED'; end if;

  select last_slip_number into v_sequence from public.desk_counters where singleton = true for update;
  if v_sequence is distinct from p_expected_slip_number then raise exception 'DESK_STATE_CHANGED'; end if;
  v_sequence := v_sequence + 1;
  update public.desk_counters set last_slip_number = v_sequence where singleton = true;

  v_slip := 'RD-' || to_char(p_date, 'YYYYMM') || '-' || lpad(v_sequence::text, 4, '0');
  insert into public.ration_distributions (family_id, distributed_on, slip_number, slip, package_size, created_by)
    values (v_family_id, p_date, v_sequence, v_slip, p_package_size, auth.uid())
    returning id into v_distribution_id;

  for v_item in select unnest(enum_range(null::public.ration_item)) loop
    v_required := (p_package ->> v_item::text)::integer;
    insert into public.ration_items (distribution_id, item, quantity) values (v_distribution_id, v_item, v_required);
    update public.inventory set quantity = quantity - v_required, updated_at = now() where item = v_item;
  end loop;

  return to_jsonb(v_slip);
end;
$$;

revoke all on function public.current_desk_role(), public.is_desk_user(), public.is_desk_supervisor() from public, anon;
revoke all on function public.register_family(text, text, text, text, integer, integer, public.family_status),
  public.add_stock(text, integer), public.resolve_family_review(uuid, text),
  public.record_distribution(text, date, jsonb, text, jsonb, date, bigint) from public, anon;
grant execute on function public.current_desk_role(), public.is_desk_user(), public.is_desk_supervisor() to authenticated;
grant execute on function public.register_family(text, text, text, text, integer, integer, public.family_status),
  public.add_stock(text, integer), public.resolve_family_review(uuid, text),
  public.record_distribution(text, date, jsonb, text, jsonb, date, bigint) to authenticated;
