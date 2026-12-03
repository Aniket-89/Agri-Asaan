-- Smart Crop Doctor white-label demo organization (ADR 0035).
-- FAKE DATA ONLY, mirroring the AgriAsaan demo in supabase/seed.sql: the same
-- territory, farmers, fields, fleet, slots and bookings under the Smart Crop
-- Doctor brand, with its own ids, emails, phone numbers and drone UIDs.
--
-- Run once in the Supabase SQL editor (or psql) AFTER migration
-- 20261207100000_tenant_onboarding, which gives the organization its crop
-- list. The whole script is one statement, so it adds everything or nothing
-- (no session state is needed). It stops if the organization already exists.
--
-- Before running:
--   1. Replace CHANGE-ME below (one place, v_password) with the demo
--      password for these accounts. Never commit the real value.
--   2. Upload the logo to Storage, bucket brand-assets, at
--      c5000000-0000-4000-8000-000000000001/smart-crop-doctor.png
--
-- Accounts (all with that password):
--   orgadmin@smartcropdoctor.test   organization_admin
--   regional@smartcropdoctor.test   regional_admin (North)
--   mitra@smartcropdoctor.test      mitra (Alpha, Beta)
--   pilot@smartcropdoctor.test      pilot (North)
--   pilot2@smartcropdoctor.test     pilot (South)
--   farmer@smartcropdoctor.test     farmer (Demo Farmer Ramesh)
--
-- Sites: https://smartcropdoctor-demo.vercel.app (hosted) and
-- http://scd.localhost:3000 (local).

do $$
declare
  v_password text := 'CHANGE-ME';
begin
  if exists (
    select 1 from public.organizations
    where id = 'c5000000-0000-4000-8000-000000000001' or slug = 'smart-crop-doctor'
  ) then
    raise exception 'Smart Crop Doctor demo organization already exists';
  end if;
  if v_password = 'CHANGE-ME' or length(v_password) < 8 then
    raise exception 'Set the demo password (at least 8 characters) before running this script';
  end if;

  -- Accounts.
  insert into auth.users (
    instance_id, id, aud, role, email, phone, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select
    '00000000-0000-0000-0000-000000000000', seed_user.id, 'authenticated', 'authenticated',
    seed_user.email, seed_user.phone,
    extensions.crypt(v_password, extensions.gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', seed_user.full_name),
    timezone('utc', now()), timezone('utc', now()),
    '', '', '', ''
  from (values
    ('c5d00000-0000-4000-8000-000000000002'::uuid, 'orgadmin@smartcropdoctor.test', 'Demo Organization Admin', '912000000102'),
    ('c5d00000-0000-4000-8000-000000000003'::uuid, 'regional@smartcropdoctor.test', 'Demo Regional Admin', '912000000103'),
    ('c5d00000-0000-4000-8000-000000000004'::uuid, 'mitra@smartcropdoctor.test', 'Demo Mitra', '912000000104'),
    ('c5d00000-0000-4000-8000-000000000005'::uuid, 'pilot@smartcropdoctor.test', 'Demo Pilot', '912000000105'),
    ('c5d00000-0000-4000-8000-000000000006'::uuid, 'farmer@smartcropdoctor.test', 'Demo Farmer', '912000000106'),
    ('c5d00000-0000-4000-8000-000000000008'::uuid, 'pilot2@smartcropdoctor.test', 'Demo Pilot Two', '912000000108')
  ) as seed_user (id, email, full_name, phone);

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
  )
  select
    gen_random_uuid(), account.id, account.id::text, 'email',
    jsonb_build_object('sub', account.id::text, 'email', account.email, 'email_verified', true),
    timezone('utc', now()), timezone('utc', now()), timezone('utc', now())
  from auth.users as account
  where account.email like '%@smartcropdoctor.test';

  -- Organization, brand and site. The crop list is added by the
  -- organizations_seed_standard_crops trigger.
  insert into public.organizations (id, name, slug, organization_type)
  values ('c5000000-0000-4000-8000-000000000001', 'Smart Crop Doctor', 'smart-crop-doctor', 'customer');

  insert into public.organization_settings (
    tenant_id, default_locale, timezone, brand_name, brand_primary_color, brand_accent_color,
    brand_tagline, brand_logo_path, upi_id, upi_payee_name
  )
  values (
    'c5000000-0000-4000-8000-000000000001', 'hi', 'Asia/Kolkata', 'Smart Crop Doctor',
    '#1b5e20', '#0b4f5c', 'AI-Integrated Crop Health Platform',
    'c5000000-0000-4000-8000-000000000001/smart-crop-doctor.png',
    -- Payments are simulated (ADR 0022): @example handles move no money.
    'smartcropdoctor.demo@example', 'Smart Crop Doctor (demo)'
  );

  insert into public.organization_domains (tenant_id, hostname, is_primary, is_verified)
  values
    ('c5000000-0000-4000-8000-000000000001', 'smartcropdoctor-demo.vercel.app', true, true),
    ('c5000000-0000-4000-8000-000000000001', 'scd.localhost', false, true);

  insert into public.organization_features (tenant_id, feature_key, enabled)
  values
    ('c5000000-0000-4000-8000-000000000001', 'drone_spraying', true),
    ('c5000000-0000-4000-8000-000000000001', 'crop_monitoring', true),
    ('c5000000-0000-4000-8000-000000000001', 'farmer_self_registration', true);

  insert into public.organization_members (tenant_id, organization_id, user_id, role)
  select 'c5000000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-000000000001', member.user_id, member.role::public.organization_role
  from (values
    ('c5d00000-0000-4000-8000-000000000002'::uuid, 'organization_admin'),
    ('c5d00000-0000-4000-8000-000000000003'::uuid, 'regional_admin'),
    ('c5d00000-0000-4000-8000-000000000004'::uuid, 'mitra'),
    ('c5d00000-0000-4000-8000-000000000005'::uuid, 'pilot'),
    ('c5d00000-0000-4000-8000-000000000006'::uuid, 'farmer'),
    ('c5d00000-0000-4000-8000-000000000008'::uuid, 'pilot')
  ) as member (user_id, role);

  -- Territory (fake names, approximate demo coordinates).
  insert into public.regions (id, tenant_id, name, rate_per_acre)
  values
    ('c5e10000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-000000000001', 'Demo North Region', 450),
    ('c5e10000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-000000000001', 'Demo South Region', 500);

  -- North covers Mathura district, South covers Agra district (LGD codes).
  insert into public.region_districts (tenant_id, region_id, district_code)
  values
    ('c5000000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000001', 167),
    ('c5000000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000002', 118);

  insert into public.villages (id, tenant_id, region_id, name, lgd_code, latitude, longitude)
  values
    ('c5e20000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000001', 'Demo Village Alpha', '900001', 29.000000, 77.000000),
    ('c5e20000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000001', 'Demo Village Beta', '900002', 29.050000, 77.050000),
    ('c5e20000-0000-4000-8000-000000000003', 'c5000000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000002', 'Demo Village Gamma', null, 26.900000, 75.800000);

  insert into public.regional_admin_regions (tenant_id, region_id, user_id)
  values ('c5000000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000001', 'c5d00000-0000-4000-8000-000000000003');

  insert into public.mitra_villages (tenant_id, village_id, user_id)
  values
    ('c5000000-0000-4000-8000-000000000001', 'c5e20000-0000-4000-8000-000000000001', 'c5d00000-0000-4000-8000-000000000004'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e20000-0000-4000-8000-000000000002', 'c5d00000-0000-4000-8000-000000000004');

  -- Farmers (fake names; obviously fake 92000xxxxx phone numbers).
  insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at)
  values
    ('c5e30000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-000000000001', 'c5e20000-0000-4000-8000-000000000001', 'Demo Farmer Ramesh', '9200000101', timezone('utc', now())),
    ('c5e30000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-000000000001', 'c5e20000-0000-4000-8000-000000000001', 'Demo Farmer Sunita', '9200000102', timezone('utc', now())),
    ('c5e30000-0000-4000-8000-000000000003', 'c5000000-0000-4000-8000-000000000001', 'c5e20000-0000-4000-8000-000000000002', 'Demo Farmer Mohan', '9200000103', timezone('utc', now())),
    ('c5e30000-0000-4000-8000-000000000004', 'c5000000-0000-4000-8000-000000000001', 'c5e20000-0000-4000-8000-000000000003', 'Demo Farmer Kavita', '9200000104', timezone('utc', now()));

  -- farmer@smartcropdoctor.test is Demo Farmer Ramesh.
  update public.farmers set profile_id = 'c5d00000-0000-4000-8000-000000000006'
  where id = 'c5e30000-0000-4000-8000-000000000001';

  insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
  select field.id, 'c5000000-0000-4000-8000-000000000001', field.farmer_id, field.name, crop.id, field.area_acres, field.latitude, field.longitude
  from (values
    ('c5e40000-0000-4000-8000-000000000001'::uuid, 'c5e30000-0000-4000-8000-000000000001'::uuid, 'Canal-side plot', 'wheat', 3.50, 29.002000, 77.003000),
    ('c5e40000-0000-4000-8000-000000000002'::uuid, 'c5e30000-0000-4000-8000-000000000001'::uuid, 'Home plot', 'mustard', 1.25, 29.004000, 76.998000),
    ('c5e40000-0000-4000-8000-000000000003'::uuid, 'c5e30000-0000-4000-8000-000000000002'::uuid, 'East plot', 'paddy', 2.00, 29.006000, 77.006000),
    ('c5e40000-0000-4000-8000-000000000004'::uuid, 'c5e30000-0000-4000-8000-000000000003'::uuid, 'Main plot', 'sugarcane', 5.00, 29.052000, 77.051000),
    ('c5e40000-0000-4000-8000-000000000005'::uuid, 'c5e30000-0000-4000-8000-000000000004'::uuid, 'Well plot', 'cotton', 4.00, 26.902000, 75.802000)
  ) as field (id, farmer_id, name, crop_code, area_acres, latitude, longitude)
  join public.tenant_crops as crop
    on crop.tenant_id = 'c5000000-0000-4000-8000-000000000001' and crop.code = field.crop_code;

  -- The ~3.5-acre boundary the satellite scan reads.
  update public.fields
  set boundary = 'SRID=4326;POLYGON((77.00239 29.00146, 77.00361 29.00146, 77.00361 29.00254, 77.00239 29.00254, 77.00239 29.00146))'
  where id = 'c5e40000-0000-4000-8000-000000000001';

  -- Fleet (fake UIDs).
  insert into public.drones (tenant_id, uid, model, home_region_id, status)
  values
    ('c5000000-0000-4000-8000-000000000001', 'SCD-DEMO-N01', 'Demo Sprayer 10L', 'c5e10000-0000-4000-8000-000000000001', 'active'),
    ('c5000000-0000-4000-8000-000000000001', 'SCD-DEMO-N02', 'Demo Sprayer 16L', 'c5e10000-0000-4000-8000-000000000001', 'maintenance'),
    ('c5000000-0000-4000-8000-000000000001', 'SCD-DEMO-S01', 'Demo Sprayer 10L', 'c5e10000-0000-4000-8000-000000000002', 'active');

  insert into public.pilot_profiles (tenant_id, user_id, home_region_id, license_number)
  values
    ('c5000000-0000-4000-8000-000000000001', 'c5d00000-0000-4000-8000-000000000005', 'c5e10000-0000-4000-8000-000000000001', 'RPC-SCD-0001'),
    ('c5000000-0000-4000-8000-000000000001', 'c5d00000-0000-4000-8000-000000000008', 'c5e10000-0000-4000-8000-000000000002', 'RPC-SCD-0002');

  -- Spraying slots (local time, Asia/Kolkata).
  insert into public.spray_slots (id, tenant_id, name_en, name_hi, start_time, end_time, sort_order)
  values
    ('c5e70000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-000000000001', 'Early morning', 'सुबह जल्दी', '06:00', '09:00', 10),
    ('c5e70000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-000000000001', 'Morning', 'सुबह', '09:00', '11:30', 20),
    ('c5e70000-0000-4000-8000-000000000003', 'c5000000-0000-4000-8000-000000000001', 'Evening', 'शाम', '16:00', '18:30', 30);

  -- Bookings, written directly with the snapshots and history create_booking
  -- would produce: Ramesh's request, Mohan's confirmed (unassigned) booking,
  -- Kavita's booking assigned to Pilot Two, and Sunita's job today for Pilot.
  insert into public.bookings (id, tenant_id, farmer_id, village_id, region_id, status, preferred_date, slot_id, notes, total_acres, requested_by)
  values
    ('c5e60000-0000-4000-8000-000000000001', 'c5000000-0000-4000-8000-000000000001', 'c5e30000-0000-4000-8000-000000000001',
     'c5e20000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000001', 'requested', current_date + 3,
     'c5e70000-0000-4000-8000-000000000001', 'Fake demo note: aphid spotted on wheat.', 4.75, 'c5d00000-0000-4000-8000-000000000004'),
    ('c5e60000-0000-4000-8000-000000000002', 'c5000000-0000-4000-8000-000000000001', 'c5e30000-0000-4000-8000-000000000003',
     'c5e20000-0000-4000-8000-000000000002', 'c5e10000-0000-4000-8000-000000000001', 'confirmed', current_date + 5,
     'c5e70000-0000-4000-8000-000000000001', null, 5.00, 'c5d00000-0000-4000-8000-000000000004'),
    ('c5e60000-0000-4000-8000-000000000003', 'c5000000-0000-4000-8000-000000000001', 'c5e30000-0000-4000-8000-000000000004',
     'c5e20000-0000-4000-8000-000000000003', 'c5e10000-0000-4000-8000-000000000002', 'assigned', current_date + 7,
     'c5e70000-0000-4000-8000-000000000001', null, 4.00, 'c5d00000-0000-4000-8000-000000000002'),
    ('c5e60000-0000-4000-8000-000000000004', 'c5000000-0000-4000-8000-000000000001', 'c5e30000-0000-4000-8000-000000000002',
     'c5e20000-0000-4000-8000-000000000001', 'c5e10000-0000-4000-8000-000000000001', 'assigned', (now() at time zone 'Asia/Kolkata')::date,
     'c5e70000-0000-4000-8000-000000000003', null, 2.00, 'c5d00000-0000-4000-8000-000000000004');

  insert into public.booking_fields (tenant_id, booking_id, farmer_id, field_id, field_name, crop_code, crop_name_en, crop_name_hi, area_acres, latitude, longitude)
  select booking.tenant_id, booking.id, booking.farmer_id, field.id, field.name, crop.code, crop.name_en, crop.name_hi, field.area_acres, field.latitude, field.longitude
  from (values
    ('c5e60000-0000-4000-8000-000000000001'::uuid, 'c5e40000-0000-4000-8000-000000000001'::uuid),
    ('c5e60000-0000-4000-8000-000000000001'::uuid, 'c5e40000-0000-4000-8000-000000000002'::uuid),
    ('c5e60000-0000-4000-8000-000000000002'::uuid, 'c5e40000-0000-4000-8000-000000000004'::uuid),
    ('c5e60000-0000-4000-8000-000000000003'::uuid, 'c5e40000-0000-4000-8000-000000000005'::uuid),
    ('c5e60000-0000-4000-8000-000000000004'::uuid, 'c5e40000-0000-4000-8000-000000000003'::uuid)
  ) as line (booking_id, field_id)
  join public.bookings as booking on booking.id = line.booking_id
  join public.fields as field on field.id = line.field_id
  join public.tenant_crops as crop on crop.id = field.crop_id;

  insert into public.booking_assignments (tenant_id, booking_id, pilot_user_id, drone_id, work_period, assigned_by)
  select booking.tenant_id, booking.id, assignment.pilot_user_id, drone.id,
    tstzrange(
      (booking.preferred_date + slot.start_time) at time zone 'Asia/Kolkata',
      (booking.preferred_date + slot.end_time) at time zone 'Asia/Kolkata',
      '[)'
    ),
    assignment.assigned_by
  from (values
    ('c5e60000-0000-4000-8000-000000000003'::uuid, 'c5d00000-0000-4000-8000-000000000008'::uuid, 'SCD-DEMO-S01', 'c5d00000-0000-4000-8000-000000000002'::uuid),
    ('c5e60000-0000-4000-8000-000000000004'::uuid, 'c5d00000-0000-4000-8000-000000000005'::uuid, 'SCD-DEMO-N01', 'c5d00000-0000-4000-8000-000000000003'::uuid)
  ) as assignment (booking_id, pilot_user_id, drone_uid, assigned_by)
  join public.bookings as booking on booking.id = assignment.booking_id
  join public.spray_slots as slot on slot.id = booking.slot_id
  join public.drones as drone on drone.tenant_id = booking.tenant_id and drone.uid = assignment.drone_uid;

  insert into public.booking_status_history (tenant_id, booking_id, from_status, to_status, reason, actor_id)
  values
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000001', null, 'requested', null, 'c5d00000-0000-4000-8000-000000000004'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000002', null, 'requested', null, 'c5d00000-0000-4000-8000-000000000004'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000002', 'requested', 'confirmed', null, 'c5d00000-0000-4000-8000-000000000003'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000003', null, 'requested', null, 'c5d00000-0000-4000-8000-000000000002'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000003', 'requested', 'confirmed', null, 'c5d00000-0000-4000-8000-000000000002'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000003', 'confirmed', 'assigned', null, 'c5d00000-0000-4000-8000-000000000002'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000004', null, 'requested', null, 'c5d00000-0000-4000-8000-000000000004'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000004', 'requested', 'confirmed', null, 'c5d00000-0000-4000-8000-000000000003'),
    ('c5000000-0000-4000-8000-000000000001', 'c5e60000-0000-4000-8000-000000000004', 'confirmed', 'assigned', null, 'c5d00000-0000-4000-8000-000000000003');
end;
$$;
