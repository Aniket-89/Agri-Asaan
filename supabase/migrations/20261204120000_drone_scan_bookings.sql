-- Drone scan bookings reuse the spray booking workflow as a distinct service type.
-- Existing bookings remain spraying requests so this migration is backward compatible.

create type public.booking_service_type as enum ('spray', 'drone_scan');

alter table public.bookings
  add column service_type public.booking_service_type not null default 'spray';

create index bookings_service_type_idx
  on public.bookings (tenant_id, region_id, service_type, preferred_date, status);

drop function public.create_booking(uuid, uuid, uuid[], date, uuid, text);

create or replace function public.create_booking(
  p_booking_id uuid,
  p_farmer_id uuid,
  p_field_ids uuid[],
  p_preferred_date date,
  p_slot_id uuid,
  p_service_type public.booking_service_type,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_farmer public.farmers%rowtype;
  v_existing public.bookings%rowtype;
  v_slot public.spray_slots%rowtype;
  v_now timestamp;
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_field_count integer := coalesce(cardinality(p_field_ids), 0);
  v_region_id uuid;
  v_total numeric(10, 2);
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_existing from public.bookings where id = p_booking_id;
  if found then
    if v_existing.farmer_id = p_farmer_id
       and v_existing.service_type = p_service_type
       and public.can_view_booking(p_booking_id) then
      return p_booking_id;
    end if;
    raise exception 'booking id already used' using errcode = '23505';
  end if;

  if not public.can_book_for_farmer(p_farmer_id) then
    raise exception 'not allowed to book for this farmer' using errcode = '42501';
  end if;
  select * into v_farmer from public.farmers where id = p_farmer_id;
  v_now := public.tenant_local_now(v_farmer.tenant_id);

  if not v_farmer.is_active then
    raise exception 'farmer is inactive' using errcode = '23514', hint = 'farmer_inactive';
  end if;

  v_region_id := public.farmer_service_region(p_farmer_id);
  if v_region_id is null then
    raise exception 'this address is outside the service area' using errcode = '23514', hint = 'no_service_area';
  end if;

  if v_field_count = 0 or v_field_count > 20
     or (select count(distinct field_id) from unnest(p_field_ids) as field_id) <> v_field_count then
    raise exception 'choose between 1 and 20 different fields' using errcode = '23514', hint = 'invalid_fields';
  end if;
  if p_preferred_date is null or p_preferred_date < v_now::date or p_preferred_date > v_now::date + 60 then
    raise exception 'preferred date must be within the next 60 days' using errcode = '23514', hint = 'date_out_of_range';
  end if;
  if v_notes is not null and char_length(v_notes) > 500 then
    raise exception 'notes are too long' using errcode = '23514', hint = 'invalid_notes';
  end if;

  select * into v_slot from public.spray_slots
  where id = p_slot_id and tenant_id = v_farmer.tenant_id and is_active;
  if not found or (p_preferred_date = v_now::date and v_slot.start_time <= v_now::time) then
    raise exception 'choose an available slot' using errcode = '23514', hint = 'invalid_slot';
  end if;

  perform 1 from public.fields where id = any(p_field_ids) for update;

  if (
    select count(*) from public.fields as field
    where field.id = any(p_field_ids)
      and field.farmer_id = p_farmer_id
      and field.tenant_id = v_farmer.tenant_id
      and field.is_active
  ) <> v_field_count then
    raise exception 'fields must be active fields of this farmer' using errcode = '23514', hint = 'invalid_fields';
  end if;

  if p_service_type = 'drone_scan' and exists (
    select 1
    from public.fields as field
    where field.id = any(p_field_ids)
      and field.boundary is null
  ) then
    raise exception 'drone scans require field boundaries' using errcode = '23514', hint = 'field_boundary_required';
  end if;

  if exists (
    select 1
    from public.booking_fields as line
    join public.bookings as booking on booking.id = line.booking_id
    where line.field_id = any(p_field_ids)
      and booking.service_type = p_service_type
      and booking.status in ('requested', 'confirmed', 'assigned', 'in_progress')
  ) then
    raise exception 'a field already has an open booking for this service' using errcode = '23514', hint = 'field_already_booked';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended('slot:' || v_region_id::text || ':' || p_preferred_date::text || ':' || p_slot_id::text, 0)
  );
  if public.slot_remaining_capacity(v_region_id, p_preferred_date, p_slot_id) <= 0 then
    raise exception 'this slot is full' using errcode = '23514', hint = 'slot_full';
  end if;

  select sum(field.area_acres) into v_total from public.fields as field where field.id = any(p_field_ids);

  insert into public.bookings (
    id, tenant_id, farmer_id, village_id, region_id, status, preferred_date,
    slot_id, service_type, notes, total_acres, requested_by
  )
  values (
    p_booking_id, v_farmer.tenant_id, p_farmer_id, v_farmer.village_id, v_region_id,
    'requested', p_preferred_date, p_slot_id, p_service_type, v_notes, v_total, v_caller
  );

  insert into public.booking_fields (
    tenant_id, booking_id, farmer_id, field_id, field_name,
    crop_code, crop_name_en, crop_name_hi, area_acres, latitude, longitude
  )
  select
    v_farmer.tenant_id, p_booking_id, p_farmer_id, field.id, field.name,
    crop.code, crop.name_en, crop.name_hi, field.area_acres, field.latitude, field.longitude
  from public.fields as field
  join public.tenant_crops as crop on crop.id = field.crop_id
  where field.id = any(p_field_ids);

  insert into public.booking_status_history (tenant_id, booking_id, from_status, to_status, actor_id)
  values (v_farmer.tenant_id, p_booking_id, null, 'requested', v_caller);

  return p_booking_id;
end;
$$;

revoke execute on function public.create_booking(uuid, uuid, uuid[], date, uuid, public.booking_service_type, text) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid[], date, uuid, public.booking_service_type, text) to authenticated;

-- Compatibility wrapper for existing clients and tests. It always creates a
-- spray booking; the web app passes p_service_type explicitly for scans.
create or replace function public.create_booking(
  p_booking_id uuid,
  p_farmer_id uuid,
  p_field_ids uuid[],
  p_preferred_date date,
  p_slot_id uuid,
  p_notes text default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select public.create_booking(
    $1, $2, $3, $4, $5, 'spray'::public.booking_service_type, $6
  );
$$;

revoke execute on function public.create_booking(uuid, uuid, uuid[], date, uuid, text) from public, anon;
grant execute on function public.create_booking(uuid, uuid, uuid[], date, uuid, text) to authenticated;
