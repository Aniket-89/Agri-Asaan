begin;

create extension if not exists pgtap;

select plan(22);

-- Fixtures (fake data only). Tenant A: regions North and South; villages
-- N1 (the mitra's), N2 (North, someone else's) and S1; a mitra for N1, a
-- North regional admin and a pilot. Tenant B: its own region, village,
-- mitra and an unplaced farmer.
insert into auth.users (id, aud, role, email, created_at)
values
  ('d4000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'mu-mitra@example.test', now()),
  ('d4000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'mu-north@example.test', now()),
  ('d4000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'mu-pilot@example.test', now()),
  ('d4000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'mu-mitra-b@example.test', now());

insert into public.organizations (id, name, slug)
values
  ('d4a00000-0000-4000-8000-00000000000a', 'MU Tenant A', 'mu-tenant-a'),
  ('d4a00000-0000-4000-8000-00000000000b', 'MU Tenant B', 'mu-tenant-b');

insert into public.organization_members (tenant_id, organization_id, user_id, role)
values
  ('d4a00000-0000-4000-8000-00000000000a', 'd4a00000-0000-4000-8000-00000000000a', 'd4000000-0000-4000-8000-000000000001', 'mitra'),
  ('d4a00000-0000-4000-8000-00000000000a', 'd4a00000-0000-4000-8000-00000000000a', 'd4000000-0000-4000-8000-000000000002', 'regional_admin'),
  ('d4a00000-0000-4000-8000-00000000000a', 'd4a00000-0000-4000-8000-00000000000a', 'd4000000-0000-4000-8000-000000000003', 'pilot'),
  ('d4a00000-0000-4000-8000-00000000000b', 'd4a00000-0000-4000-8000-00000000000b', 'd4000000-0000-4000-8000-000000000004', 'mitra');

insert into public.regions (id, tenant_id, name)
values
  ('d4100000-0000-4000-8000-000000000001', 'd4a00000-0000-4000-8000-00000000000a', 'North'),
  ('d4100000-0000-4000-8000-000000000002', 'd4a00000-0000-4000-8000-00000000000a', 'South'),
  ('d4100000-0000-4000-8000-000000000003', 'd4a00000-0000-4000-8000-00000000000b', 'B Region');
insert into public.villages (id, tenant_id, region_id, name)
values
  ('d4200000-0000-4000-8000-000000000001', 'd4a00000-0000-4000-8000-00000000000a', 'd4100000-0000-4000-8000-000000000001', 'N1'),
  ('d4200000-0000-4000-8000-000000000002', 'd4a00000-0000-4000-8000-00000000000a', 'd4100000-0000-4000-8000-000000000001', 'N2'),
  ('d4200000-0000-4000-8000-000000000003', 'd4a00000-0000-4000-8000-00000000000a', 'd4100000-0000-4000-8000-000000000002', 'S1'),
  ('d4200000-0000-4000-8000-000000000004', 'd4a00000-0000-4000-8000-00000000000b', 'd4100000-0000-4000-8000-000000000003', 'B1');
insert into public.regional_admin_regions (tenant_id, region_id, user_id)
values ('d4a00000-0000-4000-8000-00000000000a', 'd4100000-0000-4000-8000-000000000001', 'd4000000-0000-4000-8000-000000000002');
insert into public.mitra_villages (tenant_id, village_id, user_id)
values
  ('d4a00000-0000-4000-8000-00000000000a', 'd4200000-0000-4000-8000-000000000001', 'd4000000-0000-4000-8000-000000000001'),
  ('d4a00000-0000-4000-8000-00000000000b', 'd4200000-0000-4000-8000-000000000004', 'd4000000-0000-4000-8000-000000000004');

-- Farmers: unplaced in North (fU), unplaced in South (fUS), placed in N2
-- (fN2), placed in N1 (fN1), unplaced in tenant B (fB).
insert into public.farmers (id, tenant_id, village_id, region_id, full_name, phone, consent_recorded_at, pincode, locality, address_line)
values
  ('d4f00000-0000-4000-8000-000000000001', 'd4a00000-0000-4000-8000-00000000000a', null, 'd4100000-0000-4000-8000-000000000001', 'MU Unplaced North', '9876511001', now(), '281001', 'Fake Town', 'Fake road 1'),
  ('d4f00000-0000-4000-8000-000000000002', 'd4a00000-0000-4000-8000-00000000000a', null, 'd4100000-0000-4000-8000-000000000002', 'MU Unplaced South', '9876511002', now(), '282001', 'Fake South', 'Fake road 2'),
  ('d4f00000-0000-4000-8000-000000000003', 'd4a00000-0000-4000-8000-00000000000a', 'd4200000-0000-4000-8000-000000000002', null, 'MU Placed N2', '9876511003', now(), null, null, null),
  ('d4f00000-0000-4000-8000-000000000004', 'd4a00000-0000-4000-8000-00000000000a', 'd4200000-0000-4000-8000-000000000001', null, 'MU Placed N1', '9876511004', now(), null, null, null),
  ('d4f00000-0000-4000-8000-000000000005', 'd4a00000-0000-4000-8000-00000000000b', null, 'd4100000-0000-4000-8000-000000000003', 'MU Unplaced B', '9876511005', now(), '283001', 'Fake B', 'Fake road 5');

-- Bookings made by the farmers themselves (requested_by null here).
insert into public.bookings (id, tenant_id, farmer_id, village_id, region_id, preferred_date, total_acres, requested_by)
values
  ('d4b00000-0000-4000-8000-000000000001', 'd4a00000-0000-4000-8000-00000000000a', 'd4f00000-0000-4000-8000-000000000001', null, 'd4100000-0000-4000-8000-000000000001', current_date + 3, 1, null),
  ('d4b00000-0000-4000-8000-000000000002', 'd4a00000-0000-4000-8000-00000000000a', 'd4f00000-0000-4000-8000-000000000002', null, 'd4100000-0000-4000-8000-000000000002', current_date + 3, 1, null),
  ('d4b00000-0000-4000-8000-000000000003', 'd4a00000-0000-4000-8000-00000000000a', 'd4f00000-0000-4000-8000-000000000003', 'd4200000-0000-4000-8000-000000000002', 'd4100000-0000-4000-8000-000000000001', current_date + 3, 1, null),
  ('d4b00000-0000-4000-8000-000000000004', 'd4a00000-0000-4000-8000-00000000000a', 'd4f00000-0000-4000-8000-000000000004', 'd4200000-0000-4000-8000-000000000001', 'd4100000-0000-4000-8000-000000000001', current_date + 3, 1, null),
  ('d4b00000-0000-4000-8000-000000000005', 'd4a00000-0000-4000-8000-00000000000b', 'd4f00000-0000-4000-8000-000000000005', null, 'd4100000-0000-4000-8000-000000000003', current_date + 3, 1, null);

select is(
  has_function_privilege('anon', 'public.is_mitra_in_region(uuid)', 'execute'),
  false, 'anonymous users cannot call is_mitra_in_region'
);

set local role authenticated;

-- ── The mitra of N1 ─────────────────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd4000000-0000-4000-8000-000000000001';

select is((select count(*)::integer from public.bookings where id = 'd4b00000-0000-4000-8000-000000000001'), 1,
  'a mitra sees a booking of an unplaced farmer in their region');
select is((select count(*)::integer from public.farmers where id = 'd4f00000-0000-4000-8000-000000000001'), 1,
  'a mitra sees an unplaced farmer in their region');
select is((select count(*)::integer from public.bookings where id = 'd4b00000-0000-4000-8000-000000000004'), 1,
  'a mitra still sees bookings in their own village');
select is((select count(*)::integer from public.bookings where id = 'd4b00000-0000-4000-8000-000000000002'), 0,
  'a mitra does not see unplaced farmers'' bookings in another region');
select is((select count(*)::integer from public.farmers where id = 'd4f00000-0000-4000-8000-000000000002'), 0,
  'a mitra does not see unplaced farmers in another region');
select is((select count(*)::integer from public.bookings where id = 'd4b00000-0000-4000-8000-000000000003'), 0,
  'a mitra does not see bookings in another village of their region');
select is((select count(*)::integer from public.farmers where id = 'd4f00000-0000-4000-8000-000000000003'), 0,
  'a mitra does not see farmers placed in another village of their region');
select is((select count(*)::integer from public.bookings where tenant_id = 'd4a00000-0000-4000-8000-00000000000b'), 0,
  'a mitra sees nothing from another tenant');

-- View only.
select is(public.can_manage_farmer('d4f00000-0000-4000-8000-000000000001'), false,
  'a mitra cannot manage an unplaced farmer they can see');
select throws_ok(
  $$select public.set_booking_status('d4b00000-0000-4000-8000-000000000001', 'cancelled')$$,
  '42501', null, 'a mitra cannot cancel a booking they can only view'
);
update public.farmers set full_name = 'Changed' where id = 'd4f00000-0000-4000-8000-000000000001';
reset role;
select is((select full_name from public.farmers where id = 'd4f00000-0000-4000-8000-000000000001'), 'MU Unplaced North',
  'a mitra cannot edit an unplaced farmer they can see');
set local role authenticated;
set local "request.jwt.claim.sub" = 'd4000000-0000-4000-8000-000000000001';
select throws_ok(
  $$select public.create_booking(gen_random_uuid(), 'd4f00000-0000-4000-8000-000000000001', array[]::uuid[], current_date + 2, null, null)$$,
  '42501', null, 'a mitra cannot book for an unplaced farmer'
);

-- Registering a farmer with an address.
select lives_ok(
  $$insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at, pincode, locality, address_line, subdistrict_code)
    values ('d4f00000-0000-4000-8000-000000000010', 'd4a00000-0000-4000-8000-00000000000a', 'd4200000-0000-4000-8000-000000000001',
      'MU New Farmer', '9876511010', now(), '281001', 'Fake Town', 'Near the fake well', 764)$$,
  'a mitra registers a farmer in their village with an address'
);
select is(
  (select pincode || '|' || locality || '|' || address_line || '|' || subdistrict_code from public.farmers where id = 'd4f00000-0000-4000-8000-000000000010'),
  '281001|Fake Town|Near the fake well|764', 'the address is stored'
);
select throws_ok(
  $$insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at, pincode, locality, address_line)
    values (gen_random_uuid(), 'd4a00000-0000-4000-8000-00000000000a', 'd4200000-0000-4000-8000-000000000002',
      'MU Wrong Village', '9876511011', now(), '281001', 'Fake Town', 'Fake road')$$,
  '42501', null, 'a mitra cannot register a farmer in a village they do not cover'
);
select throws_ok(
  $$insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at, pincode, locality, address_line)
    values (gen_random_uuid(), 'd4a00000-0000-4000-8000-00000000000a', 'd4200000-0000-4000-8000-000000000001',
      'MU Bad Pincode', '9876511012', now(), '0123', 'Fake Town', 'Fake road')$$,
  '23514', null, 'an invalid pincode is refused'
);

-- ── Once the farmer is placed in someone else's village ────────────────────
reset role;
update public.farmers set village_id = 'd4200000-0000-4000-8000-000000000002' where id = 'd4f00000-0000-4000-8000-000000000001';
set local role authenticated;
set local "request.jwt.claim.sub" = 'd4000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.bookings where id = 'd4b00000-0000-4000-8000-000000000001'), 0,
  'after placement in another village the mitra no longer sees the booking');
select is((select count(*)::integer from public.farmers where id = 'd4f00000-0000-4000-8000-000000000001'), 0,
  'after placement in another village the mitra no longer sees the farmer');

-- ── Other roles gain nothing ───────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd4000000-0000-4000-8000-000000000003';
select is(public.is_mitra_in_region('d4100000-0000-4000-8000-000000000001'), false,
  'a pilot is not a mitra of any region');
select is((select count(*)::integer from public.bookings where tenant_id = 'd4a00000-0000-4000-8000-00000000000a'), 0,
  'a pilot with no assignment sees no bookings');

set local "request.jwt.claim.sub" = 'd4000000-0000-4000-8000-000000000004';
select is((select count(*)::integer from public.farmers where tenant_id = 'd4a00000-0000-4000-8000-00000000000a'), 0,
  'another tenant''s mitra sees no farmers of this tenant');

select * from finish();
rollback;
