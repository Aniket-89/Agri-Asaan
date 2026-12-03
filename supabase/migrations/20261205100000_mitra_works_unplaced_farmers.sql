-- Mitras book and add fields for farmers waiting for a village (ADR 0032,
-- revised 2026-12-03).
--
-- A mitra with an assigned village in a region may add and edit fields
-- (boundaries and soil tests included) and book for farmers of that region
-- who have no village yet. Editing the farmer, deleting fields, placing the
-- farmer and managing bookings stay with region managers: can_manage_farmer,
-- fields_delete, place-farmer rules and the booking status RPCs are
-- unchanged.

-- Whether the caller may work on the farmer's fields and bookings: anyone who
-- manages the farmer, or a mitra of the region while the farmer has no
-- village.
create or replace function public.can_work_on_farmer(p_farmer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select
      public.can_manage_farmer(farmer.id)
      or (
        farmer.village_id is null
        and farmer.region_id is not null
        and public.is_mitra_in_region(farmer.region_id)
      )
    from public.farmers as farmer
    where farmer.id = p_farmer_id
  ), false);
$$;

revoke execute on function public.can_work_on_farmer(uuid) from public, anon;
grant execute on function public.can_work_on_farmer(uuid) to authenticated;

-- As in 20261127120000, with can_work_on_farmer in place of
-- can_manage_farmer. set_field_boundary runs as the caller, so boundaries
-- follow fields_update.
drop policy fields_insert on public.fields;
create policy fields_insert on public.fields
for insert to authenticated
with check (public.can_work_on_farmer(farmer_id) or public.is_own_farmer(farmer_id));

drop policy fields_update on public.fields;
create policy fields_update on public.fields
for update to authenticated
using (public.can_work_on_farmer(farmer_id) or public.is_own_farmer(farmer_id))
with check (public.can_work_on_farmer(farmer_id) or public.is_own_farmer(farmer_id));

-- As in 20261203100000: the same rule as fields_update (soil tests and their
-- report files).
create or replace function public.can_edit_field(p_tenant_id uuid, p_field_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.fields as field
    where field.id = p_field_id
      and field.tenant_id = p_tenant_id
      and (public.can_work_on_farmer(field.farmer_id) or public.is_own_farmer(field.farmer_id))
  );
$$;

-- As in 20261124150000, with can_work_on_farmer in place of
-- can_manage_farmer (create_booking and list_slot_availability use it).
create or replace function public.can_book_for_farmer(p_farmer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select
      public.can_work_on_farmer(farmer.id)
      or (
        farmer.profile_id is not distinct from auth.uid()
        and public.has_organization_role(farmer.tenant_id, array['farmer']::public.organization_role[])
      )
    from public.farmers as farmer
    where farmer.id = p_farmer_id
  ), false);
$$;
