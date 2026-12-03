begin;
-- These fixtures build their own crop lists; skip the standard list new
-- organizations get (migration 20261207100000_tenant_onboarding).
alter table public.organizations disable trigger organizations_seed_standard_crops;

create extension if not exists pgtap;

select plan(26);

-- Fixtures (fake data only): one tenant with a mitra for village 1, a
-- farmer in village 1 and another in village 2, a pilot, and a field in a
-- second tenant.
insert into auth.users (id, aud, role, email, created_at)
values
  ('d8000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'st-mitra@example.test', now()),
  ('d8000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'st-farmer-1@example.test', now()),
  ('d8000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'st-farmer-2@example.test', now()),
  ('d8000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'st-pilot@example.test', now()),
  ('d8000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'st-other-admin@example.test', now());

insert into public.organizations (id, name, slug)
values
  ('d8a00000-0000-4000-8000-00000000000a', 'ST Tenant', 'st-tenant'),
  ('d8a00000-0000-4000-8000-00000000000b', 'ST Other', 'st-other');

insert into public.organization_members (tenant_id, organization_id, user_id, role)
values
  ('d8a00000-0000-4000-8000-00000000000a', 'd8a00000-0000-4000-8000-00000000000a', 'd8000000-0000-4000-8000-000000000001', 'mitra'),
  ('d8a00000-0000-4000-8000-00000000000a', 'd8a00000-0000-4000-8000-00000000000a', 'd8000000-0000-4000-8000-000000000002', 'farmer'),
  ('d8a00000-0000-4000-8000-00000000000a', 'd8a00000-0000-4000-8000-00000000000a', 'd8000000-0000-4000-8000-000000000003', 'farmer'),
  ('d8a00000-0000-4000-8000-00000000000a', 'd8a00000-0000-4000-8000-00000000000a', 'd8000000-0000-4000-8000-000000000004', 'pilot'),
  ('d8a00000-0000-4000-8000-00000000000b', 'd8a00000-0000-4000-8000-00000000000b', 'd8000000-0000-4000-8000-000000000005', 'organization_admin');

insert into public.regions (id, tenant_id, name)
values
  ('d8100000-0000-4000-8000-000000000001', 'd8a00000-0000-4000-8000-00000000000a', 'ST Region'),
  ('d8100000-0000-4000-8000-000000000002', 'd8a00000-0000-4000-8000-00000000000b', 'ST Other Region');
insert into public.villages (id, tenant_id, region_id, name)
values
  ('d8200000-0000-4000-8000-000000000001', 'd8a00000-0000-4000-8000-00000000000a', 'd8100000-0000-4000-8000-000000000001', 'ST Village 1'),
  ('d8200000-0000-4000-8000-000000000002', 'd8a00000-0000-4000-8000-00000000000a', 'd8100000-0000-4000-8000-000000000001', 'ST Village 2'),
  ('d8200000-0000-4000-8000-000000000003', 'd8a00000-0000-4000-8000-00000000000b', 'd8100000-0000-4000-8000-000000000002', 'ST Other Village');
insert into public.mitra_villages (tenant_id, village_id, user_id)
values ('d8a00000-0000-4000-8000-00000000000a', 'd8200000-0000-4000-8000-000000000001', 'd8000000-0000-4000-8000-000000000001');
insert into public.tenant_crops (id, tenant_id, code, name_en, name_hi)
values
  ('d8c00000-0000-4000-8000-000000000001', 'd8a00000-0000-4000-8000-00000000000a', 'wheat', 'Wheat', 'गेहूँ'),
  ('d8c00000-0000-4000-8000-000000000002', 'd8a00000-0000-4000-8000-00000000000b', 'wheat', 'Wheat', 'गेहूँ');

insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at, profile_id)
values
  ('d8f00000-0000-4000-8000-000000000001', 'd8a00000-0000-4000-8000-00000000000a', 'd8200000-0000-4000-8000-000000000001', 'ST Farmer 1', '9000001101', now(), 'd8000000-0000-4000-8000-000000000002'),
  ('d8f00000-0000-4000-8000-000000000002', 'd8a00000-0000-4000-8000-00000000000a', 'd8200000-0000-4000-8000-000000000002', 'ST Farmer 2', '9000001102', now(), 'd8000000-0000-4000-8000-000000000003'),
  ('d8f00000-0000-4000-8000-000000000003', 'd8a00000-0000-4000-8000-00000000000b', 'd8200000-0000-4000-8000-000000000003', 'ST Other Farmer', '9000001103', now(), null);

-- Field 1: farmer 1, village 1 (the mitra's). Field 2: farmer 2, village 2.
-- Field 3: the other tenant.
insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
values
  ('d8e00000-0000-4000-8000-000000000001', 'd8a00000-0000-4000-8000-00000000000a', 'd8f00000-0000-4000-8000-000000000001', 'ST Plot 1', 'd8c00000-0000-4000-8000-000000000001', 2, 27.5, 77.6),
  ('d8e00000-0000-4000-8000-000000000002', 'd8a00000-0000-4000-8000-00000000000a', 'd8f00000-0000-4000-8000-000000000002', 'ST Plot 2', 'd8c00000-0000-4000-8000-000000000001', 2, 27.5, 77.6),
  ('d8e00000-0000-4000-8000-000000000003', 'd8a00000-0000-4000-8000-00000000000b', 'd8f00000-0000-4000-8000-000000000003', 'ST Other Plot', 'd8c00000-0000-4000-8000-000000000002', 2, 27.5, 77.6);

-- A test on field 2 and one on the other tenant's field, made as postgres.
insert into public.field_soil_tests (id, tenant_id, field_id, tested_on, ph)
values
  ('d8d00000-0000-4000-8000-000000000002', 'd8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000002', '2026-10-01', 7.1),
  ('d8d00000-0000-4000-8000-000000000003', 'd8a00000-0000-4000-8000-00000000000b', 'd8e00000-0000-4000-8000-000000000003', '2026-10-01', 7.4);

-- ── Farmer 1 ───────────────────────────────────────────────────────────────
set local role authenticated;
set local "request.jwt.claim.sub" = 'd8000000-0000-4000-8000-000000000002';

select lives_ok(
  $$insert into public.field_soil_tests (id, tenant_id, field_id, tested_on, lab_name, ph, organic_carbon_pct, nitrogen_kg_ha, report_path)
    values ('d8d00000-0000-4000-8000-000000000001', 'd8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-20', 'ST Lab', 7.8, 0.42, 240,
            'd8a00000-0000-4000-8000-00000000000a/d8e00000-0000-4000-8000-000000000001/d8d00000-0000-4000-8000-000000000001.pdf')$$,
  'a farmer adds a soil test to their own field'
);
select is(
  (select created_by from public.field_soil_tests where id = 'd8d00000-0000-4000-8000-000000000001'),
  'd8000000-0000-4000-8000-000000000002'::uuid,
  'who added it is stamped from the session'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000002', '2026-11-20', 7)$$,
  '42501', null, 'a farmer cannot add a soil test to another farmer''s field'
);
select is(
  (select count(*)::integer from public.field_soil_tests),
  1, 'a farmer reads only the soil tests of their own fields'
);
select lives_ok(
  $$update public.field_soil_tests set ph = 7.6 where id = 'd8d00000-0000-4000-8000-000000000001'$$,
  'a farmer edits their own soil test'
);
select is(
  (select ph from public.field_soil_tests where id = 'd8d00000-0000-4000-8000-000000000001'),
  7.60::numeric, 'the edit is saved'
);
select throws_ok(
  $$update public.field_soil_tests set created_by = null where id = 'd8d00000-0000-4000-8000-000000000001'$$,
  '42501', null, 'who added a test cannot be changed'
);
update public.field_soil_tests set ph = 1 where id = 'd8d00000-0000-4000-8000-000000000002';
reset role;
select is(
  (select ph from public.field_soil_tests where id = 'd8d00000-0000-4000-8000-000000000002'),
  7.10::numeric, 'a farmer cannot change another farmer''s soil test'
);

-- Values and dates.
set local role authenticated;
set local "request.jwt.claim.sub" = 'd8000000-0000-4000-8000-000000000002';
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-20', 15)$$,
  '23514', null, 'a pH above 14 is refused'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, lab_name)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-20', 'Empty')$$,
  '23514', null, 'a test needs at least one value'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', current_date + 10, 7)$$,
  '23514', null, 'a test cannot be dated in the future'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph, report_path)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-20', 7,
            'd8a00000-0000-4000-8000-00000000000a/d8e00000-0000-4000-8000-000000000002/d8d00000-0000-4000-8000-000000000009.pdf')$$,
  '23514', null, 'a report path must name the test''s own field'
);

-- Report files.
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('soil-reports', 'd8a00000-0000-4000-8000-00000000000a/d8e00000-0000-4000-8000-000000000001/d8d00000-0000-4000-8000-000000000001.pdf')$$,
  'a farmer uploads a report for their own field'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('soil-reports', 'd8a00000-0000-4000-8000-00000000000a/d8e00000-0000-4000-8000-000000000002/d8d00000-0000-4000-8000-000000000008.pdf')$$,
  '42501', null, 'a farmer cannot upload a report for another farmer''s field'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('soil-reports', 'd8a00000-0000-4000-8000-00000000000a/d8e00000-0000-4000-8000-000000000001/report.exe')$$,
  '42501', null, 'report file names must follow the expected pattern'
);
select is(
  (select count(*)::integer from storage.objects where bucket_id = 'soil-reports'),
  1, 'a farmer reads their own field''s reports'
);

-- ── Mitra ──────────────────────────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd8000000-0000-4000-8000-000000000001';
select is(
  (select count(*)::integer from public.field_soil_tests),
  1, 'a mitra reads soil tests of fields in their villages only'
);
select lives_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, potassium_kg_ha, zinc_ppm)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-25', 180, 0.5)$$,
  'a mitra adds a soil test for a field in their village'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000002', '2026-11-25', 7)$$,
  '42501', null, 'a mitra cannot add a soil test outside their villages'
);
select lives_ok(
  $$delete from public.field_soil_tests where tested_on = '2026-11-25'$$,
  'a mitra deletes a soil test in their village'
);
select is(
  (select count(*)::integer from public.field_soil_tests where tested_on = '2026-11-25'),
  0, 'the deleted test is gone'
);

-- ── Pilot ──────────────────────────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd8000000-0000-4000-8000-000000000004';
select is(
  (select count(*)::integer from public.field_soil_tests),
  0, 'a pilot reads no soil tests'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-25', 7)$$,
  '42501', null, 'a pilot cannot add soil tests'
);
select is(
  (select count(*)::integer from storage.objects where bucket_id = 'soil-reports'),
  0, 'a pilot reads no reports'
);

-- ── Another tenant ─────────────────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd8000000-0000-4000-8000-000000000005';
select is(
  (select count(*)::integer from public.field_soil_tests),
  1, 'another tenant''s admin reads only their own tenant''s soil tests'
);
select throws_ok(
  $$insert into public.field_soil_tests (tenant_id, field_id, tested_on, ph)
    values ('d8a00000-0000-4000-8000-00000000000a', 'd8e00000-0000-4000-8000-000000000001', '2026-11-25', 7)$$,
  '42501', null, 'another tenant''s admin cannot add soil tests here'
);

select * from finish();
rollback;
