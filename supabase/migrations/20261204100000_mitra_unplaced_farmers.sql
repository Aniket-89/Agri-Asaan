-- Mitras and farmers waiting for a village (ADR 0032, amending ADR 0021).
--
-- 1. Mitras and admins registering a farmer now record the same address as
--    a farmer's own sign-up, so the address columns become insertable.
-- 2. A mitra may view (not manage) farmers who have no village yet in a
--    region where the mitra covers at least one village, and those farmers'
--    village-less bookings. Managing the farmer, booking for them and acting
--    on the booking stay with region managers (can_manage_farmer and the
--    booking RPCs are unchanged).

-- ── 1. Address on insert ────────────────────────────────────────────────────
-- Format checks (farmers_pincode_format, farmers_locality_length,
-- farmers_address_line_length) and the insert policy still apply; the region
-- is still set only by triggers.
grant insert (pincode, locality, address_line, subdistrict_code) on public.farmers to authenticated;

-- ── 2. Mitra visibility of unplaced farmers ────────────────────────────────

-- Whether the caller is a mitra with at least one assigned village in the
-- region.
create or replace function public.is_mitra_in_region(p_region_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.mitra_villages as assignment
    join public.villages as village
      on village.id = assignment.village_id
     and village.tenant_id = assignment.tenant_id
    join public.organization_members as member
      on member.organization_id = assignment.tenant_id
     and member.user_id = assignment.user_id
    where village.region_id = p_region_id
      and assignment.user_id = auth.uid()
      and member.role = 'mitra'
  );
$$;

revoke execute on function public.is_mitra_in_region(uuid) from public, anon;
grant execute on function public.is_mitra_in_region(uuid) to authenticated;

-- As in 20261127110000, plus mitras of the region for farmers with no
-- village yet.
create or replace function public.can_view_farmer(p_farmer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.farmers as farmer
    where farmer.id = p_farmer_id
      and (
        public.can_manage_farmer_location(farmer.tenant_id, farmer.village_id, farmer.region_id)
        or (
          farmer.profile_id = auth.uid()
          and public.has_organization_role(farmer.tenant_id, array['farmer']::public.organization_role[])
        )
        or (
          farmer.village_id is null
          and farmer.region_id is not null
          and public.is_mitra_in_region(farmer.region_id)
        )
      )
  );
$$;

-- As in 20261124160000, plus mitras of the region for bookings of farmers
-- with no village yet. Once the farmer is placed, open bookings move into
-- the village (place_farmer_open_bookings) and the village rule applies.
create or replace function public.can_view_booking(p_booking_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.bookings as booking
    join public.farmers as farmer on farmer.id = booking.farmer_id
    where booking.id = p_booking_id
      and (
        public.can_manage_region(booking.region_id)
        or public.is_mitra_for_village(booking.village_id)
        or (booking.requested_by = auth.uid() and public.is_organization_member(booking.tenant_id))
        or (
          farmer.profile_id = auth.uid()
          and public.has_organization_role(booking.tenant_id, array['farmer']::public.organization_role[])
        )
        or (
          exists (
            select 1 from public.booking_assignments as assignment
            where assignment.booking_id = booking.id
              and assignment.is_current
              and assignment.pilot_user_id = auth.uid()
          )
          and public.has_organization_role(booking.tenant_id, array['pilot']::public.organization_role[])
        )
        or (
          booking.village_id is null
          and farmer.village_id is null
          and booking.region_id is not null
          and public.is_mitra_in_region(booking.region_id)
        )
      )
  );
$$;

-- The farmers select policy checks the same rules inline (as in
-- 20261127110000), so it gains the same clause.
drop policy farmers_select on public.farmers;
create policy farmers_select on public.farmers
for select to authenticated
using (
  public.can_manage_farmer_location(tenant_id, village_id, region_id)
  or (
    profile_id = auth.uid()
    and public.has_organization_role(tenant_id, array['farmer']::public.organization_role[])
  )
  or (
    village_id is null
    and region_id is not null
    and public.is_mitra_in_region(region_id)
  )
);
