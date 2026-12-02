-- Local development seed. FAKE DATA ONLY: never add real people, phone
-- numbers, farms, or customer details. Applied by `npm run db:reset`.
--
-- Every seeded user signs in with the password: demo-password-123
--
--   owner@agriasaan.test      platform_owner (no organization membership)
--   orgadmin@agriasaan.test   AgriAsaan       organization_admin
--   regional@agriasaan.test   AgriAsaan       regional_admin
--   mitra@agriasaan.test      AgriAsaan       mitra
--   pilot@agriasaan.test      AgriAsaan       pilot
--   farmer@agriasaan.test     AgriAsaan       farmer
--   admin@greenfield.test     Greenfield Agri organization_admin (white-label demo)
--   pilot2@agriasaan.test     AgriAsaan       pilot (South)
--
-- Domains: http://localhost:3000 and the hosted demo (agri-asaan.vercel.app)
-- are AgriAsaan's site, where farmers can register themselves (ADR 0018).
-- White-label branding demo: http://greenfield.localhost:3000 resolves to the
-- Greenfield brand, which does not accept farmer sign-ups.

with seed_users (id, email, full_name, phone) as (
  values
    ('d0000000-0000-4000-8000-000000000001'::uuid, 'owner@agriasaan.test', 'Demo Platform Owner', null),
    ('d0000000-0000-4000-8000-000000000002'::uuid, 'orgadmin@agriasaan.test', 'Demo Organization Admin', '910000000102'),
    ('d0000000-0000-4000-8000-000000000003'::uuid, 'regional@agriasaan.test', 'Demo Regional Admin', '910000000103'),
    ('d0000000-0000-4000-8000-000000000004'::uuid, 'mitra@agriasaan.test', 'Demo Mitra', '910000000104'),
    ('d0000000-0000-4000-8000-000000000005'::uuid, 'pilot@agriasaan.test', 'Demo Pilot', '910000000105'),
    ('d0000000-0000-4000-8000-000000000006'::uuid, 'farmer@agriasaan.test', 'Demo Farmer', '910000000106'),
    ('d0000000-0000-4000-8000-000000000007'::uuid, 'admin@greenfield.test', 'Demo Greenfield Admin', '910000000107'),
    ('d0000000-0000-4000-8000-000000000008'::uuid, 'pilot2@agriasaan.test', 'Demo Pilot Two', '910000000108')
),
inserted_users as (
  insert into auth.users (
    instance_id, id, aud, role, email, phone, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, phone,
    extensions.crypt('demo-password-123', extensions.gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', full_name),
    timezone('utc', now()), timezone('utc', now()),
    '', '', '', ''
  from seed_users
  returning id, email
)
insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  timezone('utc', now()), timezone('utc', now()), timezone('utc', now())
from inserted_users;

insert into public.platform_staff (user_id, role, status, created_by)
values (
  'd0000000-0000-4000-8000-000000000001',
  'platform_owner',
  'active',
  'd0000000-0000-4000-8000-000000000001'
);

insert into public.organizations (id, name, slug, organization_type, created_by)
values
  ('e0000000-0000-4000-8000-000000000001', 'AgriAsaan', 'agriasaan', 'agriasaan', 'd0000000-0000-4000-8000-000000000001'),
  ('e0000000-0000-4000-8000-000000000002', 'Greenfield Agri Services', 'greenfield-agri', 'customer', 'd0000000-0000-4000-8000-000000000001');

insert into public.organization_settings (
  tenant_id, default_locale, timezone, brand_name, brand_primary_color, brand_accent_color, brand_tagline,
  brand_logo_path
)
values
  ('e0000000-0000-4000-8000-000000000001', 'hi', 'Asia/Kolkata', 'AgriAsaan', '#414d3e', '#7b826b', 'Drone · Crop Monitoring · Farm Services',
   -- Uploaded from supabase/storage/brand-assets by `npm run db:reset`.
   'e0000000-0000-4000-8000-000000000001/agriasaan-leaf.png'),
  ('e0000000-0000-4000-8000-000000000002', 'en', 'Asia/Kolkata', 'Greenfield Agri', '#1d4ed8', '#f59e0b', 'Fake demo tenant · Spraying services', null);

-- Payments are simulated (ADR 0022): an @example UPI handle is rejected by
-- every payment app, so scanning the demo QR can never move real money.
update public.organization_settings
set upi_id = 'agriasaan.demo@example', upi_payee_name = 'AgriAsaan (demo)'
where tenant_id = 'e0000000-0000-4000-8000-000000000001';

insert into public.organization_domains (tenant_id, hostname, is_primary, is_verified)
values
  ('e0000000-0000-4000-8000-000000000001', 'agri-asaan.vercel.app', true, true),
  ('e0000000-0000-4000-8000-000000000001', 'localhost', false, true),
  ('e0000000-0000-4000-8000-000000000002', 'greenfield.localhost', true, true);

insert into public.organization_features (tenant_id, feature_key, enabled)
values
  ('e0000000-0000-4000-8000-000000000001', 'drone_spraying', true),
  ('e0000000-0000-4000-8000-000000000001', 'crop_monitoring', true),
  ('e0000000-0000-4000-8000-000000000001', 'farmer_self_registration', true),
  ('e0000000-0000-4000-8000-000000000002', 'drone_spraying', true);

insert into public.organization_members (tenant_id, organization_id, user_id, role)
values
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002', 'organization_admin'),
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000003', 'regional_admin'),
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000004', 'mitra'),
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000005', 'pilot'),
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000006', 'farmer'),
  ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000007', 'organization_admin'),
  ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000008', 'pilot');

-- Territory (fake names and approximate demo coordinates only).
insert into public.regions (id, tenant_id, name)
values
  ('e1000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Demo North Region'),
  ('e1000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Demo South Region'),
  ('e1000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002', 'Greenfield Demo Region');

-- Spraying rates per acre (ADR 0022), demo values.
update public.regions set rate_per_acre = 450 where id = 'e1000000-0000-4000-8000-000000000001';
update public.regions set rate_per_acre = 500 where id = 'e1000000-0000-4000-8000-000000000002';

-- Districts each region covers (ADR 0023, LGD codes): farmers registering
-- from a tehsil in these districts join the region even when their village
-- is not listed. North covers Mathura district, South covers Agra district;
-- any other district shows "outside service area".
insert into public.region_districts (tenant_id, region_id, district_code)
values
  ('e0000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 167),
  ('e0000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000002', 118);

insert into public.villages (id, tenant_id, region_id, name, lgd_code, latitude, longitude)
values
  ('e2000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'Demo Village Alpha', '900001', 29.000000, 77.000000),
  ('e2000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'Demo Village Beta', '900002', 29.050000, 77.050000),
  ('e2000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000002', 'Demo Village Gamma', null, 26.900000, 75.800000),
  ('e2000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000003', 'Greenfield Demo Village', null, null, null);

-- regional@agriasaan.test covers the North region; mitra@agriasaan.test covers Alpha and Beta.
insert into public.regional_admin_regions (tenant_id, region_id, user_id)
values ('e0000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000003');

insert into public.mitra_villages (tenant_id, village_id, user_id)
values
  ('e0000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000004'),
  ('e0000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000004');

-- Crop lists (tenant configuration): the standard Indian list from
-- migration 20261201100000_indian_crop_list.
insert into public.tenant_crops (tenant_id, code, name_en, name_hi, category, sort_order)
select tenant.id, crop.code, crop.name_en, crop.name_hi, crop.category, crop.sort_order
from (values
  ('e0000000-0000-4000-8000-000000000001'::uuid),
  ('e0000000-0000-4000-8000-000000000002'::uuid)
) as tenant (id)
cross join (values
  ('wheat', 'Wheat', 'गेहूँ', 'cereal', 10),
  ('paddy', 'Paddy', 'धान', 'cereal', 20),
  ('maize', 'Maize', 'मक्का', 'cereal', 60),
  ('bajra', 'Bajra (pearl millet)', 'बाजरा', 'cereal', 100),
  ('jowar', 'Jowar (sorghum)', 'ज्वार', 'cereal', 110),
  ('barley', 'Barley', 'जौ', 'cereal', 120),
  ('ragi', 'Ragi (finger millet)', 'रागी', 'cereal', 130),

  ('chana', 'Chana (gram)', 'चना', 'pulse', 100),
  ('arhar', 'Arhar (tur)', 'अरहर', 'pulse', 110),
  ('moong', 'Moong', 'मूँग', 'pulse', 120),
  ('urad', 'Urad', 'उड़द', 'pulse', 130),
  ('masoor', 'Masoor (lentil)', 'मसूर', 'pulse', 140),
  ('peas', 'Peas', 'मटर', 'pulse', 150),

  ('mustard', 'Mustard', 'सरसों', 'oilseed', 50),
  ('soybean', 'Soybean', 'सोयाबीन', 'oilseed', 100),
  ('groundnut', 'Groundnut', 'मूँगफली', 'oilseed', 110),
  ('sunflower', 'Sunflower', 'सूरजमुखी', 'oilseed', 120),
  ('sesame', 'Sesame', 'तिल', 'oilseed', 130),
  ('castor', 'Castor', 'अरंडी', 'oilseed', 140),
  ('linseed', 'Linseed', 'अलसी', 'oilseed', 150),

  ('sugarcane', 'Sugarcane', 'गन्ना', 'cash', 30),
  ('cotton', 'Cotton', 'कपास', 'cash', 40),
  ('jute', 'Jute', 'जूट', 'cash', 100),
  ('tobacco', 'Tobacco', 'तंबाकू', 'cash', 110),

  ('potato', 'Potato', 'आलू', 'vegetable', 100),
  ('onion', 'Onion', 'प्याज़', 'vegetable', 110),
  ('tomato', 'Tomato', 'टमाटर', 'vegetable', 120),
  ('brinjal', 'Brinjal', 'बैंगन', 'vegetable', 130),
  ('cauliflower', 'Cauliflower', 'फूलगोभी', 'vegetable', 140),
  ('cabbage', 'Cabbage', 'पत्तागोभी', 'vegetable', 150),
  ('okra', 'Okra (bhindi)', 'भिंडी', 'vegetable', 160),
  ('chilli', 'Chilli', 'मिर्च', 'vegetable', 170),
  ('garlic', 'Garlic', 'लहसुन', 'vegetable', 180),

  ('turmeric', 'Turmeric', 'हल्दी', 'spice', 100),
  ('cumin', 'Cumin', 'जीरा', 'spice', 110),
  ('coriander', 'Coriander', 'धनिया', 'spice', 120),
  ('ginger', 'Ginger', 'अदरक', 'spice', 130),

  ('mango', 'Mango', 'आम', 'fruit', 100),
  ('banana', 'Banana', 'केला', 'fruit', 110),
  ('guava', 'Guava', 'अमरूद', 'fruit', 120),
  ('kinnow', 'Kinnow', 'किन्नू', 'fruit', 130),
  ('pomegranate', 'Pomegranate', 'अनार', 'fruit', 140),
  ('papaya', 'Papaya', 'पपीता', 'fruit', 150),
  ('grapes', 'Grapes', 'अंगूर', 'fruit', 160),
  ('tea', 'Tea', 'चाय', 'fruit', 170),
  ('coconut', 'Coconut', 'नारियल', 'fruit', 180),

  ('berseem', 'Berseem', 'बरसीम', 'fodder', 100),

  ('other', 'Other', 'अन्य', 'other', 1000)
) as crop (code, name_en, name_hi, category, sort_order);

-- Farmers (fake names; phone numbers are obviously fake 90000xxxxx values).
insert into public.farmers (id, tenant_id, village_id, full_name, phone, consent_recorded_at)
values
  ('e3000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000001', 'Demo Farmer Ramesh', '9000000101', timezone('utc', now())),
  ('e3000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000001', 'Demo Farmer Sunita', '9000000102', timezone('utc', now())),
  ('e3000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002', 'Demo Farmer Mohan', '9000000103', timezone('utc', now())),
  ('e3000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000003', 'Demo Farmer Kavita', '9000000104', timezone('utc', now()));

-- farmer@agriasaan.test is linked to Demo Farmer Ramesh's record.
update public.farmers set profile_id = 'd0000000-0000-4000-8000-000000000006'
where id = 'e3000000-0000-4000-8000-000000000001';

insert into public.fields (id, tenant_id, farmer_id, name, crop_id, area_acres, latitude, longitude)
select field.id, 'e0000000-0000-4000-8000-000000000001', field.farmer_id, field.name, crop.id, field.area_acres, field.latitude, field.longitude
from (values
  ('e4000000-0000-4000-8000-000000000001'::uuid, 'e3000000-0000-4000-8000-000000000001'::uuid, 'Canal-side plot', 'wheat', 3.50, 29.002000, 77.003000),
  ('e4000000-0000-4000-8000-000000000002'::uuid, 'e3000000-0000-4000-8000-000000000001'::uuid, 'Home plot', 'mustard', 1.25, 29.004000, 76.998000),
  ('e4000000-0000-4000-8000-000000000003'::uuid, 'e3000000-0000-4000-8000-000000000002'::uuid, 'East plot', 'paddy', 2.00, 29.006000, 77.006000),
  ('e4000000-0000-4000-8000-000000000004'::uuid, 'e3000000-0000-4000-8000-000000000003'::uuid, 'Main plot', 'sugarcane', 5.00, 29.052000, 77.051000),
  ('e4000000-0000-4000-8000-000000000005'::uuid, 'e3000000-0000-4000-8000-000000000004'::uuid, 'Well plot', 'cotton', 4.00, 26.902000, 75.802000)
) as field (id, farmer_id, name, crop_code, area_acres, latitude, longitude)
join public.tenant_crops as crop
  on crop.tenant_id = 'e0000000-0000-4000-8000-000000000001' and crop.code = field.crop_code;

-- Demo boundary for satellite work: a ~3.5-acre square centred on the pin,
-- matching the field's recorded area (checked with ST_Area).
update public.fields
set boundary = 'SRID=4326;POLYGON((77.00239 29.00146, 77.00361 29.00146, 77.00361 29.00254, 77.00239 29.00254, 77.00239 29.00146))'
where id = 'e4000000-0000-4000-8000-000000000001';

-- Fleet: demo drones (fake UIDs) and pilot profiles.
insert into public.drones (tenant_id, uid, model, home_region_id, status)
values
  ('e0000000-0000-4000-8000-000000000001', 'UA-DEMO-N01', 'Demo Sprayer 10L', 'e1000000-0000-4000-8000-000000000001', 'active'),
  ('e0000000-0000-4000-8000-000000000001', 'UA-DEMO-N02', 'Demo Sprayer 16L', 'e1000000-0000-4000-8000-000000000001', 'maintenance'),
  ('e0000000-0000-4000-8000-000000000001', 'UA-DEMO-S01', 'Demo Sprayer 10L', 'e1000000-0000-4000-8000-000000000002', 'active'),
  ('e0000000-0000-4000-8000-000000000002', 'GF-DEMO-01', 'Demo Sprayer 10L', 'e1000000-0000-4000-8000-000000000003', 'active');

-- New pilots are created by regional admins through the invite flow; these
-- two seeded pilots stand in for already-onboarded ones.
insert into public.pilot_profiles (tenant_id, user_id, home_region_id, license_number)
values
  ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000005', 'e1000000-0000-4000-8000-000000000001', 'RPC-DEMO-0001'),
  ('e0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000008', 'e1000000-0000-4000-8000-000000000002', 'RPC-DEMO-0002');

-- Bookings (seed runs without a session, so rows are written directly, with
-- the same snapshots and history create_booking would produce).
insert into public.bookings (id, tenant_id, farmer_id, village_id, region_id, status, preferred_date, notes, total_acres, requested_by)
values
  ('e6000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'e3000000-0000-4000-8000-000000000001',
   'e2000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'requested', current_date + 3,
   'Fake demo note: aphid spotted on wheat.', 4.75, 'd0000000-0000-4000-8000-000000000004'),
  ('e6000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'e3000000-0000-4000-8000-000000000003',
   'e2000000-0000-4000-8000-000000000002', 'e1000000-0000-4000-8000-000000000001', 'confirmed', current_date + 5,
   null, 5.00, 'd0000000-0000-4000-8000-000000000004'),
  ('e6000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001', 'e3000000-0000-4000-8000-000000000004',
   'e2000000-0000-4000-8000-000000000003', 'e1000000-0000-4000-8000-000000000002', 'requested', current_date + 7,
   null, 4.00, 'd0000000-0000-4000-8000-000000000002');

insert into public.booking_fields (tenant_id, booking_id, farmer_id, field_id, field_name, crop_code, crop_name_en, crop_name_hi, area_acres, latitude, longitude)
select booking.tenant_id, booking.id, booking.farmer_id, field.id, field.name, crop.code, crop.name_en, crop.name_hi, field.area_acres, field.latitude, field.longitude
from (values
  ('e6000000-0000-4000-8000-000000000001'::uuid, 'e4000000-0000-4000-8000-000000000001'::uuid),
  ('e6000000-0000-4000-8000-000000000001'::uuid, 'e4000000-0000-4000-8000-000000000002'::uuid),
  ('e6000000-0000-4000-8000-000000000002'::uuid, 'e4000000-0000-4000-8000-000000000004'::uuid),
  ('e6000000-0000-4000-8000-000000000003'::uuid, 'e4000000-0000-4000-8000-000000000005'::uuid)
) as line (booking_id, field_id)
join public.bookings as booking on booking.id = line.booking_id
join public.fields as field on field.id = line.field_id
join public.tenant_crops as crop on crop.id = field.crop_id;

insert into public.booking_status_history (tenant_id, booking_id, from_status, to_status, reason, actor_id)
values
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000001', null, 'requested', null, 'd0000000-0000-4000-8000-000000000004'),
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000002', null, 'requested', null, 'd0000000-0000-4000-8000-000000000004'),
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000002', 'requested', 'confirmed', null, 'd0000000-0000-4000-8000-000000000003'),
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000003', null, 'requested', null, 'd0000000-0000-4000-8000-000000000002');

-- Spraying slots (organization configuration, local time Asia/Kolkata).
insert into public.spray_slots (id, tenant_id, name_en, name_hi, start_time, end_time, sort_order)
values
  ('e7000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001', 'Early morning', 'सुबह जल्दी', '06:00', '09:00', 10),
  ('e7000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Morning', 'सुबह', '09:00', '11:30', 20),
  ('e7000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001', 'Evening', 'शाम', '16:00', '18:30', 30),
  ('e7000000-0000-4000-8000-000000000011', 'e0000000-0000-4000-8000-000000000002', 'Early morning', 'सुबह जल्दी', '06:00', '09:00', 10),
  ('e7000000-0000-4000-8000-000000000012', 'e0000000-0000-4000-8000-000000000002', 'Evening', 'शाम', '16:00', '18:30', 30);

-- Seeded bookings hold the early-morning slot.
update public.bookings set slot_id = 'e7000000-0000-4000-8000-000000000001'
where tenant_id = 'e0000000-0000-4000-8000-000000000001';

-- Kavita's South booking is confirmed and assigned to Demo Pilot Two with
-- UA-DEMO-S01, so pilot2@agriasaan.test has a job under "My jobs". Mohan's
-- confirmed North booking is left unassigned to demo the assign flow.
update public.bookings set status = 'assigned'
where id = 'e6000000-0000-4000-8000-000000000003';

insert into public.booking_assignments (tenant_id, booking_id, pilot_user_id, drone_id, work_period, assigned_by)
select booking.tenant_id, booking.id, 'd0000000-0000-4000-8000-000000000008', drone.id,
  tstzrange(
    (booking.preferred_date + slot.start_time) at time zone 'Asia/Kolkata',
    (booking.preferred_date + slot.end_time) at time zone 'Asia/Kolkata',
    '[)'
  ),
  'd0000000-0000-4000-8000-000000000002'
from public.bookings as booking
join public.spray_slots as slot on slot.id = booking.slot_id
join public.drones as drone on drone.tenant_id = booking.tenant_id and drone.uid = 'UA-DEMO-S01'
where booking.id = 'e6000000-0000-4000-8000-000000000003';

insert into public.booking_status_history (tenant_id, booking_id, from_status, to_status, reason, actor_id)
values
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000003', 'requested', 'confirmed', null, 'd0000000-0000-4000-8000-000000000002'),
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000003', 'confirmed', 'assigned', null, 'd0000000-0000-4000-8000-000000000002');

-- Sunita's East plot is booked for today (Evening) and assigned to Demo Pilot
-- with UA-DEMO-N01, so pilot@agriasaan.test can start and complete a job.
insert into public.bookings (id, tenant_id, farmer_id, village_id, region_id, status, preferred_date, slot_id, total_acres, requested_by)
values (
  'e6000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000001', 'e3000000-0000-4000-8000-000000000002',
  'e2000000-0000-4000-8000-000000000001', 'e1000000-0000-4000-8000-000000000001', 'assigned',
  (now() at time zone 'Asia/Kolkata')::date, 'e7000000-0000-4000-8000-000000000003', 2.00, 'd0000000-0000-4000-8000-000000000004'
);

insert into public.booking_fields (tenant_id, booking_id, farmer_id, field_id, field_name, crop_code, crop_name_en, crop_name_hi, area_acres, latitude, longitude)
select field.tenant_id, 'e6000000-0000-4000-8000-000000000004', field.farmer_id, field.id, field.name, crop.code, crop.name_en, crop.name_hi, field.area_acres, field.latitude, field.longitude
from public.fields as field
join public.tenant_crops as crop on crop.id = field.crop_id
where field.id = 'e4000000-0000-4000-8000-000000000003';

insert into public.booking_assignments (tenant_id, booking_id, pilot_user_id, drone_id, work_period, assigned_by)
select booking.tenant_id, booking.id, 'd0000000-0000-4000-8000-000000000005', drone.id,
  tstzrange(
    (booking.preferred_date + slot.start_time) at time zone 'Asia/Kolkata',
    (booking.preferred_date + slot.end_time) at time zone 'Asia/Kolkata',
    '[)'
  ),
  'd0000000-0000-4000-8000-000000000003'
from public.bookings as booking
join public.spray_slots as slot on slot.id = booking.slot_id
join public.drones as drone on drone.tenant_id = booking.tenant_id and drone.uid = 'UA-DEMO-N01'
where booking.id = 'e6000000-0000-4000-8000-000000000004';

insert into public.booking_status_history (tenant_id, booking_id, from_status, to_status, reason, actor_id)
values
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000004', null, 'requested', null, 'd0000000-0000-4000-8000-000000000004'),
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000004', 'requested', 'confirmed', null, 'd0000000-0000-4000-8000-000000000003'),
  ('e0000000-0000-4000-8000-000000000001', 'e6000000-0000-4000-8000-000000000004', 'confirmed', 'assigned', null, 'd0000000-0000-4000-8000-000000000003');

-- Local only: let the satellite worker (ADR 0026) log in with a fake local
-- password. Hosted passwords are set by an operator and never committed.
alter role crop_worker with login password 'local-crop-worker-password';
