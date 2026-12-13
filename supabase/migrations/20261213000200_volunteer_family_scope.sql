-- Volunteers can manage one account-owned family. Supervisors retain full desk access.
alter table public.families
  add column if not exists created_by uuid references public.profiles(user_id) on delete set null;

grant select on public.desk_counters to authenticated;

drop policy if exists "Desk users can read families" on public.families;
drop policy if exists "Desk users can read inventory" on public.inventory;
drop policy if exists "Desk users can read distributions" on public.ration_distributions;
drop policy if exists "Desk users can read ration items" on public.ration_items;
drop policy if exists "Desk users can read stock receipts" on public.stock_receipts;

create policy "Supervisors and family owners can read families" on public.families
  for select to authenticated
  using ((select public.is_desk_supervisor()) or created_by = (select auth.uid()));
create policy "Supervisors can read inventory" on public.inventory
  for select to authenticated using ((select public.is_desk_supervisor()));
create policy "Supervisors and family owners can read distributions" on public.ration_distributions
  for select to authenticated using (
    (select public.is_desk_supervisor()) or exists (
      select 1 from public.families f where f.id = family_id and f.created_by = (select auth.uid())
    )
  );
create policy "Supervisors and family owners can read ration items" on public.ration_items
  for select to authenticated using (
    (select public.is_desk_supervisor()) or exists (
      select 1 from public.ration_distributions d
      join public.families f on f.id = d.family_id
      where d.id = distribution_id and f.created_by = (select auth.uid())
    )
  );
create policy "Supervisors can read stock receipts" on public.stock_receipts
  for select to authenticated using ((select public.is_desk_supervisor()));
create policy "Supervisors can read desk counters" on public.desk_counters
  for select to authenticated using ((select public.is_desk_supervisor()));

create or replace function public.register_family(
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
declare
  v_role public.desk_role;
  v_expected_status public.family_status;
begin
  select role into v_role from public.profiles where user_id = auth.uid() for update;
  if v_role is null then raise exception 'Sign in with an authorized desk account.'; end if;
  if v_role = 'volunteer' and exists (select 1 from public.families where created_by = auth.uid()) then
    raise exception 'A Volunteer account can register only one family.';
  end if;
  if p_members is null or p_members < 1 then raise exception 'Family members must be at least one.'; end if;
  v_expected_status := case
    when p_income::numeric / p_members <= 8000 then 'eligible'::public.family_status
    when p_income::numeric / p_members <= 12000 then 'review'::public.family_status
    else 'not_eligible'::public.family_status
  end;
  if p_status is distinct from v_expected_status then raise exception 'Family eligibility does not match the submitted income.'; end if;
  insert into public.families (name, cnic, phone, area, members, income, status, created_by)
    values (p_name, p_cnic, p_phone, p_area, p_members, p_income, p_status, auth.uid());
  return jsonb_build_object('ok', true, 'status', p_status);
exception when unique_violation then
  raise exception 'A family with this CNIC is already registered.';
end;
$$;

create or replace function public.add_stock(p_item text, p_quantity integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_item public.ration_item;
begin
  if not public.is_desk_supervisor() then raise exception 'Only a supervisor can manage stock.'; end if;
  v_item := p_item::public.ration_item;
  update public.inventory set quantity = quantity + p_quantity,
    total_received = total_received + p_quantity, updated_at = now()
    where item = v_item;
  insert into public.stock_receipts (item, quantity, received_by) values (v_item, p_quantity, auth.uid());
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.record_distribution(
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
  if not public.is_desk_supervisor() then raise exception 'Only a supervisor can distribute ration.'; end if;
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
    values (v_family_id, p_date, v_sequence, v_slip, p_package_size, auth.uid()) returning id into v_distribution_id;
  for v_item in select unnest(enum_range(null::public.ration_item)) loop
    v_required := (p_package ->> v_item::text)::integer;
    insert into public.ration_items (distribution_id, item, quantity) values (v_distribution_id, v_item, v_required);
    update public.inventory set quantity = quantity - v_required, updated_at = now() where item = v_item;
  end loop;
  return to_jsonb(v_slip);
end;
$$;
