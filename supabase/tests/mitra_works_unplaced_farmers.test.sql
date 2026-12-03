begin;
-- These fixtures build their own crop lists; skip the standard list new
-- organizations get (migration 20261207100000_tenant_onboarding).
alter table public.organizations disable trigger organizations_seed_standard_crops;

create extension if not exists pgtap;

select plan(22);

-- Fixtures (fake data only). Tenant A: regions North and South; villages
-- N1 (the mitra's), N2 (North, not the mitra's) and S1; a mitra for N1, a
-- North regional admin, and one pilot and drone homed in North for slot
-- capacity. Farmers: unplaced in North (fU), unplaced in South (fS), placed
-- in N2 (fN2). Tenant B: an unplaced farmer and its own mitra.
insert into auth.users (id, aud, role, email, created_at)
values
  ('d9000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'mw-mitra@example.test', now()),
  ('d9000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'mw-north@example.test', now()),
  ('d9000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'mw-pilot@example.test', now()),
  ('d9000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'mw-mitra-b@example.test', now());

insert into public.organizations (id, name, slug)
values
  ('d9a00000-0000-4000-8000-00000000000a', 'MW Tenant A', 'mw-tenant-a'),
  ('d9a00000-0000-4000-8000-00000000000b', 'MW Tenant B', 'mw-tenant-b');

insert into public.organization_members (tenant_id, organization_id, user_id, role)
values
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000001', 'mitra'),
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000002', 'regional_admin'),
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000003', 'pilot'),
  ('d9a00000-0000-4000-8000-00000000000b', 'd9a00000-0000-4000-8000-00000000000b', 'd9000000-0000-4000-8000-000000000004', 'mitra');

insert into public.regions (id, tenant_id, name)
values
  ('d9100000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'North'),
  ('d9100000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'South'),
  ('d9100000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000b', 'B Region');
insert into public.villages (id, tenant_id, region_id, name)
values
  ('d9200000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9100000-0000-4000-8000-000000000001', 'N1'),
  ('d9200000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'd9100000-0000-4000-8000-000000000001', 'N2'),
  ('d9200000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000a', 'd9100000-0000-4000-8000-000000000002', 'S1'),
  ('d9200000-0000-4000-8000-000000000004', 'd9a00000-0000-4000-8000-00000000000b', 'd9100000-0000-4000-8000-000000000003', 'B1');
insert into public.regional_admin_regions (tenant_id, region_id, user_id)
values ('d9a00000-0000-4000-8000-00000000000a', 'd9100000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000002');
insert into public.mitra_villages (tenant_id, village_id, user_id)
values
  ('d9a00000-0000-4000-8000-00000000000a', 'd9200000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001'),
  ('d9a00000-0000-4000-8000-00000000000b', 'd9200000-0000-4000-8000-000000000004', 'd9000000-0000-4000-8000-000000000004');

insert into public.pilot_profiles (tenant_id, user_id, home_region_id, is_active)
values ('d9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000003', 'd9100000-0000-4000-8000-000000000001', true);
insert into public.drones (id, tenant_id, uid, model, home_region_id, status)
values ('d9d00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'MW-01', 'Demo', 'd9100000-0000-4000-8000-000000000001', 'active');
insert into public.spray_slots (id, tenant_id, name_en, name_hi, start_time, end_time)
values ('d9500000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'Morning', 'सुबह', '06:00', '09:00');
insert into public.tenant_crops (id, tenant_id, code, name_en, name_hi)
values
  ('d9c00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'wheat', 'Wheat', 'गेहूँ'),
  ('d9c00000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000b', 'wheat', 'Wheat', 'गेहूँ');

insert into public.farmers (id, tenant_id, village_id, region_id, full_name, phone, consent_recorded_at, pincode, locality, address_line)
values
  ('d9f00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', null, 'd9100000-0000-4000-8000-000000000001', 'MW Unplaced North', '9876522001', now(), '281001', 'Fake Town', 'Fake road 1'),
  ('d9f00000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', null, 'd9100000-0000-4000-8000-000000000002', 'MW Unplaced South', '9876522002', now(), '282001', 'Fake South', 'Fake road 2'),
  ('d9f00000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000a', 'd9200000-0000-4000-8000-000000000002', null, 'MW Placed N2', '9876522003', now(), null, null, null),
  ('d9f00000-0000-4000-8000-000000000004', 'd9a00000-0000-4000-8000-00000000000b', null, 'd9100000-0000-4000-8000-000000000003', 'MW Unplaced B', '9876522004', now(), '283001', 'Fake B', 'Fake road 4');

select is(
  has_function_privilege('anon', 'public.can_work_on_farmer(uuid)', 'execute'),
  false, 'anonymous users cannot call can_work_on_farmer'
);

set local role authenticated;

-- ── The mitra of N1 and the unplaced North farmer ──────────────────────────
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000001';

select is(public.can_work_on_farmer('d9f00000-0000-4000-8000-000000000001'), true,
  'a mitra can work on an unplaced farmer of their region');
select lives_ok(
  $$insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
    values ('d9e00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9f00000-0000-4000-8000-000000000001',
      'MW Field', 'd9c00000-0000-4000-8000-000000000001', 2, 27.5, 77.6)$$,
  'a mitra adds a field for an unplaced farmer of their region'
);
select lives_ok(
  $$select public.set_field_boundary('d9e00000-0000-4000-8000-000000000001',
    '{"type":"Polygon","coordinates":[[[77.5995,27.4995],[77.6005,27.4995],[77.6005,27.5005],[77.5995,27.5005],[77.5995,27.4995]]]}'::jsonb)$$,
  'a mitra draws the field boundary'
);
select lives_ok(
  $$insert into public.field_soil_tests (id, tenant_id, field_id, tested_on, ph)
    values ('d9b10000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001', current_date, 7.2)$$,
  'a mitra adds a soil test for the field'
);
select ok(
  (select count(*) > 0 from public.list_slot_availability('d9f00000-0000-4000-8000-000000000001', current_date + 3)),
  'a mitra sees available slots for the farmer'
);
select lives_ok(
  $$select public.create_booking('d9b00000-0000-4000-8000-000000000001', 'd9f00000-0000-4000-8000-000000000001',
    array['d9e00000-0000-4000-8000-000000000001']::uuid[], current_date + 3, 'd9500000-0000-4000-8000-000000000001', null)$$,
  'a mitra books for an unplaced farmer of their region'
);
select is(
  (select requested_by from public.bookings where id = 'd9b00000-0000-4000-8000-000000000001'),
  'd9000000-0000-4000-8000-000000000001'::uuid, 'the booking records the mitra as requester'
);
select throws_ok(
  $$select public.set_booking_status('d9b00000-0000-4000-8000-000000000001', 'confirmed')$$,
  '42501', null, 'a mitra cannot confirm the booking'
);

-- Still not the farmer's manager.
select is(public.can_manage_farmer('d9f00000-0000-4000-8000-000000000001'), false,
  'a mitra still does not manage the unplaced farmer');
update public.farmers set full_name = 'Changed' where id = 'd9f00000-0000-4000-8000-000000000001';
delete from public.fields where id = 'd9e00000-0000-4000-8000-000000000001';
reset role;
select is(
  (select full_name from public.farmers where id = 'd9f00000-0000-4000-8000-000000000001'),
  'MW Unplaced North', 'a mitra cannot edit the unplaced farmer'
);
select is(
  (select count(*)::integer from public.fields where id = 'd9e00000-0000-4000-8000-000000000001'),
  1, 'a mitra cannot delete the farmer''s field'
);
set local role authenticated;
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000001';

select lives_ok(
  $$select public.set_booking_status('d9b00000-0000-4000-8000-000000000001', 'cancelled')$$,
  'a mitra cancels their own requested booking'
);

-- ── Out of scope ───────────────────────────────────────────────────────────
select throws_ok(
  $$insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
    values (gen_random_uuid(), 'd9a00000-0000-4000-8000-00000000000a', 'd9f00000-0000-4000-8000-000000000002',
      'MW South Field', 'd9c00000-0000-4000-8000-000000000001', 1, 27.5, 77.6)$$,
  '42501', null, 'a mitra cannot add fields for an unplaced farmer of another region'
);
select throws_ok(
  $$insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
    values (gen_random_uuid(), 'd9a00000-0000-4000-8000-00000000000a', 'd9f00000-0000-4000-8000-000000000003',
      'MW N2 Field', 'd9c00000-0000-4000-8000-000000000001', 1, 27.5, 77.6)$$,
  '42501', null, 'a mitra cannot add fields for a farmer placed in another village'
);
select is(public.can_book_for_farmer('d9f00000-0000-4000-8000-000000000003'), false,
  'a mitra cannot book for a farmer placed in another village');
select is(public.can_book_for_farmer('d9f00000-0000-4000-8000-000000000004'), false,
  'a mitra cannot book for another tenant''s farmer');
select throws_ok(
  $$select public.create_booking(gen_random_uuid(), 'd9f00000-0000-4000-8000-000000000002',
    array[]::uuid[], current_date + 3, 'd9500000-0000-4000-8000-000000000001', null)$$,
  '42501', null, 'a mitra cannot book for an unplaced farmer of another region'
);

-- Other roles gain nothing.
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000003';
select is(public.can_work_on_farmer('d9f00000-0000-4000-8000-000000000001'), false,
  'a pilot cannot work on the unplaced farmer');
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000004';
select is(public.can_work_on_farmer('d9f00000-0000-4000-8000-000000000001'), false,
  'another tenant''s mitra cannot work on the farmer');

-- ── Once placed in a village the mitra does not cover ──────────────────────
reset role;
update public.farmers set village_id = 'd9200000-0000-4000-8000-000000000002' where id = 'd9f00000-0000-4000-8000-000000000001';
set local role authenticated;
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000001';
select is(public.can_work_on_farmer('d9f00000-0000-4000-8000-000000000001'), false,
  'after placement in another village the mitra can no longer work on the farmer');
select is(
  (select count(*)::integer from public.bookings where id = 'd9b00000-0000-4000-8000-000000000001'),
  1, 'the mitra still sees the booking they made'
);

select * from finish();
rollback;
