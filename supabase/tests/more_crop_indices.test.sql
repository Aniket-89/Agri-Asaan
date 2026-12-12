begin;
-- These fixtures build their own crop lists; skip the standard list new
-- organizations get (migration 20261207100000_tenant_onboarding).
alter table public.organizations disable trigger organizations_seed_standard_crops;

create extension if not exists pgtap;

select plan(9);

-- Fixtures (fake data only, ids with the d7 prefix): a farmer's field with a
-- boundary, and a second tenant's field.
insert into auth.users (id, aud, role, email, created_at)
values
  ('d7000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'mi-farmer@example.test', now()),
  ('d7000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'mi-other@example.test', now());

insert into public.organizations (id, name, slug)
values
  ('d7a00000-0000-4000-8000-00000000000a', 'MI Tenant', 'mi-tenant'),
  ('d7a00000-0000-4000-8000-00000000000b', 'MI Other', 'mi-other');

insert into public.organization_members (tenant_id, organization_id, user_id, role)
values
  ('d7a00000-0000-4000-8000-00000000000a', 'd7a00000-0000-4000-8000-00000000000a', 'd7000000-0000-4000-8000-000000000001', 'farmer'),
  ('d7a00000-0000-4000-8000-00000000000b', 'd7a00000-0000-4000-8000-00000000000b', 'd7000000-0000-4000-8000-000000000002', 'farmer');

insert into public.regions (id, tenant_id, name)
values ('d7100000-0000-4000-8000-000000000001', 'd7a00000-0000-4000-8000-00000000000a', 'MI Region');
insert into public.villages (id, tenant_id, region_id, name)
values ('d7200000-0000-4000-8000-000000000001', 'd7a00000-0000-4000-8000-00000000000a', 'd7100000-0000-4000-8000-000000000001', 'MI Village');
insert into public.tenant_crops (id, tenant_id, code, name_en, name_hi)
values ('d7c00000-0000-4000-8000-000000000001', 'd7a00000-0000-4000-8000-00000000000a', 'wheat', 'Wheat', 'गेहूँ');

insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at, profile_id)
values ('d7f00000-0000-4000-8000-000000000001', 'd7a00000-0000-4000-8000-00000000000a', 'd7200000-0000-4000-8000-000000000001', 'MI Farmer', '9000002001', now(), 'd7000000-0000-4000-8000-000000000001');

insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude, boundary, is_active)
values ('d7e00000-0000-4000-8000-000000000001', 'd7a00000-0000-4000-8000-00000000000a', 'd7f00000-0000-4000-8000-000000000001', 'MI plot', 'd7c00000-0000-4000-8000-000000000001', 3, 27.5, 77.6,
        'SRID=4326;POLYGON((77.5995 27.4995,77.6005 27.4995,77.6005 27.5005,77.5995 27.5005,77.5995 27.4995))', true);

-- ── The worker role ───────────────────────────────────────────────────────
set local role crop_worker;

select lives_ok(
  $$insert into public.field_observations (tenant_id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality,
      ndvi_mean, ndre_mean, ndmi_mean, evi2_mean, msavi2_mean, gndvi_mean, cire_mean, ndwi_mean, nbr_mean, boundary_at)
    values ('d7a00000-0000-4000-8000-00000000000a', 'd7e00000-0000-4000-8000-000000000001', '2026-12-01 05:30+00', 'sentinel-2-l2a', 's2c1-l2a-v4', 2, 'good',
            0.8, 0.385, 0.286, 0.637, 0.63, 0.698, 1.0, -0.698, 0.5,
            (select boundary_updated_at from public.fields where id = 'd7e00000-0000-4000-8000-000000000001'))$$,
  'the worker stores a pass with all nine readings'
);
select lives_ok(
  $$insert into public.field_observations (tenant_id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality, boundary_at)
    values ('d7a00000-0000-4000-8000-00000000000a', 'd7e00000-0000-4000-8000-000000000001', '2026-12-03 05:30+00', 'sentinel-2-l2a', 's2c1-l2a-v4', 95, 'cloudy',
            (select boundary_updated_at from public.fields where id = 'd7e00000-0000-4000-8000-000000000001'))$$,
  'a cloudy pass stores no readings'
);
select throws_ok(
  $$insert into public.field_observations (tenant_id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality,
      ndvi_mean, ndre_mean, ndmi_mean, evi2_mean, boundary_at)
    values ('d7a00000-0000-4000-8000-00000000000a', 'd7e00000-0000-4000-8000-000000000001', '2026-12-05 05:30+00', 'sentinel-2-l2a', 's2c1-l2a-v4', 2, 'good',
            0.8, 0.385, 0.286, 0.637,
            (select boundary_updated_at from public.fields where id = 'd7e00000-0000-4000-8000-000000000001'))$$,
  '23514', null, 'the new readings come all together or not at all'
);
select throws_ok(
  $$insert into public.field_observations (tenant_id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality,
      ndvi_mean, ndre_mean, ndmi_mean, evi2_mean, msavi2_mean, gndvi_mean, cire_mean, ndwi_mean, nbr_mean, boundary_at)
    values ('d7a00000-0000-4000-8000-00000000000a', 'd7e00000-0000-4000-8000-000000000001', '2026-12-06 05:30+00', 'sentinel-2-l2a', 's2c1-l2a-v4', 2, 'good',
            0.8, 0.385, 0.286, 0.637, 0.63, 0.698, 12.5, -0.698, 0.5,
            (select boundary_updated_at from public.fields where id = 'd7e00000-0000-4000-8000-000000000001'))$$,
  '23514', null, 'readings outside their range are refused'
);
select throws_ok(
  $$insert into public.field_observations (tenant_id, field_id, observed_at, source, processing_version, cloud_cover_pct, quality,
      evi2_mean, msavi2_mean, gndvi_mean, cire_mean, ndwi_mean, nbr_mean, boundary_at)
    values ('d7a00000-0000-4000-8000-00000000000a', 'd7e00000-0000-4000-8000-000000000001', '2026-12-07 05:30+00', 'sentinel-2-l2a', 's2c1-l2a-v4', 95, 'cloudy',
            0.637, 0.63, 0.698, 1.0, -0.698, 0.5,
            (select boundary_updated_at from public.fields where id = 'd7e00000-0000-4000-8000-000000000001'))$$,
  '23514', null, 'a cloudy pass cannot carry readings'
);
select throws_ok(
  $$update public.field_observations set evi2_mean = 0.1$$,
  '42501', null, 'the worker cannot change stored readings'
);
reset role;

-- ── Farmers ───────────────────────────────────────────────────────────────
set local role authenticated;
set local "request.jwt.claim.sub" = 'd7000000-0000-4000-8000-000000000001';
select is(
  (select array[evi2_mean, cire_mean, nbr_mean] from public.field_observations
   where field_id = 'd7e00000-0000-4000-8000-000000000001' and quality = 'good'),
  array[0.637, 1.000, 0.500]::numeric[],
  'the field''s farmer reads the new readings'
);
select throws_ok(
  $$update public.field_observations set evi2_mean = 0.1$$,
  '42501', null, 'farmers cannot change readings'
);

set local "request.jwt.claim.sub" = 'd7000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::integer from public.field_observations
   where field_id = 'd7e00000-0000-4000-8000-000000000001'),
  0, 'another tenant''s farmer sees none of the readings'
);
reset role;

select * from finish();
rollback;
