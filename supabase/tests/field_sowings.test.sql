begin;
-- These fixtures build their own crop lists; skip the standard list new
-- organizations get (migration 20261207100000_tenant_onboarding).
alter table public.organizations disable trigger organizations_seed_standard_crops;

create extension if not exists pgtap;

select plan(26);

-- Fixtures (fake data only): one tenant with a mitra for village 1, a
-- farmer in village 1 and another in village 2, a pilot, and a field in a
-- second tenant with its own admin.
insert into auth.users (id, aud, role, email, created_at)
values
  ('d9000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'sw-mitra@example.test', now()),
  ('d9000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'sw-farmer-1@example.test', now()),
  ('d9000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'sw-farmer-2@example.test', now()),
  ('d9000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'sw-pilot@example.test', now()),
  ('d9000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'sw-other-admin@example.test', now());

insert into public.organizations (id, name, slug)
values
  ('d9a00000-0000-4000-8000-00000000000a', 'SW Tenant', 'sw-tenant'),
  ('d9a00000-0000-4000-8000-00000000000b', 'SW Other', 'sw-other');

insert into public.organization_members (tenant_id, organization_id, user_id, role)
values
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000001', 'mitra'),
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000002', 'farmer'),
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000003', 'farmer'),
  ('d9a00000-0000-4000-8000-00000000000a', 'd9a00000-0000-4000-8000-00000000000a', 'd9000000-0000-4000-8000-000000000004', 'pilot'),
  ('d9a00000-0000-4000-8000-00000000000b', 'd9a00000-0000-4000-8000-00000000000b', 'd9000000-0000-4000-8000-000000000005', 'organization_admin');

insert into public.regions (id, tenant_id, name)
values
  ('d9100000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'SW Region'),
  ('d9100000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000b', 'SW Other Region');
insert into public.villages (id, tenant_id, region_id, name)
values
  ('d9200000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9100000-0000-4000-8000-000000000001', 'SW Village 1'),
  ('d9200000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'd9100000-0000-4000-8000-000000000001', 'SW Village 2'),
  ('d9200000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000b', 'd9100000-0000-4000-8000-000000000002', 'SW Other Village');
insert into public.mitra_villages (tenant_id, village_id, user_id)
values ('d9a00000-0000-4000-8000-00000000000a', 'd9200000-0000-4000-8000-000000000001', 'd9000000-0000-4000-8000-000000000001');
insert into public.tenant_crops (id, tenant_id, code, name_en, name_hi)
values
  ('d9c00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'wheat', 'Wheat', 'गेहूँ'),
  ('d9c00000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'rice', 'Rice', 'धान'),
  ('d9c00000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000b', 'wheat', 'Wheat', 'गेहूँ');

insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at, profile_id)
values
  ('d9f00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9200000-0000-4000-8000-000000000001', 'SW Farmer 1', '9000001201', now(), 'd9000000-0000-4000-8000-000000000002'),
  ('d9f00000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'd9200000-0000-4000-8000-000000000002', 'SW Farmer 2', '9000001202', now(), 'd9000000-0000-4000-8000-000000000003'),
  ('d9f00000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000b', 'd9200000-0000-4000-8000-000000000003', 'SW Other Farmer', '9000001203', now(), null);

-- Field 1: farmer 1, village 1 (the mitra's), wheat. Field 2: farmer 2,
-- village 2. Field 3: the other tenant.
insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
values
  ('d9e00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9f00000-0000-4000-8000-000000000001', 'SW Plot 1', 'd9c00000-0000-4000-8000-000000000001', 2, 27.5, 77.6),
  ('d9e00000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'd9f00000-0000-4000-8000-000000000002', 'SW Plot 2', 'd9c00000-0000-4000-8000-000000000001', 2, 27.5, 77.6),
  ('d9e00000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000b', 'd9f00000-0000-4000-8000-000000000003', 'SW Other Plot', 'd9c00000-0000-4000-8000-000000000003', 2, 27.5, 77.6);

-- A sowing on field 2 and one on the other tenant's field, made as postgres.
insert into public.field_sowings (id, tenant_id, field_id, crop_id, sown_on)
values
  ('d9d00000-0000-4000-8000-000000000002', 'd9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000002', 'd9c00000-0000-4000-8000-000000000001', '2025-11-15'),
  ('d9d00000-0000-4000-8000-000000000003', 'd9a00000-0000-4000-8000-00000000000b', 'd9e00000-0000-4000-8000-000000000003', 'd9c00000-0000-4000-8000-000000000003', '2025-11-15');

-- ── Farmer 1 ───────────────────────────────────────────────────────────────
set local role authenticated;
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000002';

select lives_ok(
  $$insert into public.field_sowings (id, tenant_id, field_id, crop_id, sown_on, variety, seed_treatment, basal_fertiliser)
    values ('d9d00000-0000-4000-8000-000000000001', 'd9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001',
            'd9c00000-0000-4000-8000-000000000002', '2026-06-20', 'Pusa Basmati 1121', 'Carbendazim 2 g/kg seed', 'DAP 50 kg/acre')$$,
  'a farmer records a sowing on their own field'
);
select is(
  (select created_by from public.field_sowings where id = 'd9d00000-0000-4000-8000-000000000001'),
  'd9000000-0000-4000-8000-000000000002'::uuid,
  'who recorded it is stamped from the session'
);
select is(
  (select crop_id from public.fields where id = 'd9e00000-0000-4000-8000-000000000001'),
  'd9c00000-0000-4000-8000-000000000002'::uuid,
  'the latest sowing sets the field''s current crop'
);
select lives_ok(
  $$insert into public.field_sowings (id, tenant_id, field_id, crop_id, sown_on)
    values ('d9d00000-0000-4000-8000-000000000004', 'd9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001',
            'd9c00000-0000-4000-8000-000000000001', '2025-11-10')$$,
  'a farmer records an earlier season'
);
select is(
  (select crop_id from public.fields where id = 'd9e00000-0000-4000-8000-000000000001'),
  'd9c00000-0000-4000-8000-000000000002'::uuid,
  'an earlier season leaves the field''s crop alone'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000002', 'd9c00000-0000-4000-8000-000000000001', '2026-06-20')$$,
  '42501', null, 'a farmer cannot record a sowing on another farmer''s field'
);
select is(
  (select count(*)::integer from public.field_sowings),
  2, 'a farmer reads only the sowings of their own fields'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001', 'd9c00000-0000-4000-8000-000000000001', current_date + 10)$$,
  '23514', null, 'a sowing cannot be dated in the future'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001', 'd9c00000-0000-4000-8000-000000000003', '2026-06-20')$$,
  '23503', null, 'a crop from another organization is refused'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on, variety)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001', 'd9c00000-0000-4000-8000-000000000001', '2026-06-20', '   ')$$,
  '23514', null, 'a blank variety is refused'
);
select throws_ok(
  $$update public.field_sowings set variety = 'Changed' where id = 'd9d00000-0000-4000-8000-000000000001'$$,
  '42501', null, 'a sowing cannot be edited, only deleted and recorded again'
);
delete from public.field_sowings where id = 'd9d00000-0000-4000-8000-000000000002';
select lives_ok(
  $$delete from public.field_sowings where id = 'd9d00000-0000-4000-8000-000000000004'$$,
  'a farmer deletes a sowing on their own field'
);
reset role;
select is(
  (select count(*)::integer from public.field_sowings
   where id in ('d9d00000-0000-4000-8000-000000000002', 'd9d00000-0000-4000-8000-000000000004')),
  1, 'the farmer''s own sowing is deleted; another farmer''s is not'
);

-- ── Mitra (village 1) ──────────────────────────────────────────────────────
set local role authenticated;
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000001';

select lives_ok(
  $$insert into public.field_sowings (id, tenant_id, field_id, crop_id, sown_on, variety)
    values ('d9d00000-0000-4000-8000-000000000005', 'd9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001',
            'd9c00000-0000-4000-8000-000000000001', '2026-11-25', 'HD 2967')$$,
  'a mitra records a sowing for a farmer in their village'
);
select is(
  (select crop_id from public.fields where id = 'd9e00000-0000-4000-8000-000000000001'),
  'd9c00000-0000-4000-8000-000000000001'::uuid,
  'the mitra''s newer sowing sets the field''s crop'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000002', 'd9c00000-0000-4000-8000-000000000001', '2026-06-20')$$,
  '42501', null, 'a mitra cannot record a sowing outside their villages'
);
select is(
  (select count(*)::integer from public.field_sowings),
  2, 'a mitra reads the sowings of their villages'' fields only'
);
select lives_ok(
  $$delete from public.field_sowings where id = 'd9d00000-0000-4000-8000-000000000005'$$,
  'a mitra deletes the latest sowing'
);
select is(
  (select crop_id from public.fields where id = 'd9e00000-0000-4000-8000-000000000001'),
  'd9c00000-0000-4000-8000-000000000002'::uuid,
  'deleting the latest sowing hands the crop back to the one now latest'
);

-- ── Pilot ──────────────────────────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000004';

select is(
  (select count(*)::integer from public.field_sowings),
  0, 'a pilot reads no sowings'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001', 'd9c00000-0000-4000-8000-000000000001', '2026-06-20')$$,
  '42501', null, 'a pilot cannot record a sowing'
);

-- ── Another tenant's admin ─────────────────────────────────────────────────
set local "request.jwt.claim.sub" = 'd9000000-0000-4000-8000-000000000005';

select is(
  (select array_agg(id) from public.field_sowings),
  array['d9d00000-0000-4000-8000-000000000003'::uuid],
  'an admin reads only their own organization''s sowings'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000a', 'd9e00000-0000-4000-8000-000000000001', 'd9c00000-0000-4000-8000-000000000001', '2026-06-20')$$,
  '42501', null, 'an admin cannot record a sowing in another organization'
);
select throws_ok(
  $$insert into public.field_sowings (tenant_id, field_id, crop_id, sown_on)
    values ('d9a00000-0000-4000-8000-00000000000b', 'd9e00000-0000-4000-8000-000000000001', 'd9c00000-0000-4000-8000-000000000003', '2026-06-20')$$,
  null, null, 'a sowing cannot point at another organization''s field'
);
delete from public.field_sowings where id = 'd9d00000-0000-4000-8000-000000000001';
reset role;
select is(
  (select count(*)::integer from public.field_sowings where id = 'd9d00000-0000-4000-8000-000000000001'),
  1, 'an admin cannot delete another organization''s sowing'
);

-- ── Anonymous ──────────────────────────────────────────────────────────────
set local role anon;
select throws_ok(
  $$select count(*) from public.field_sowings$$,
  '42501', null, 'anonymous visitors cannot read sowings'
);

select * from finish();
rollback;
