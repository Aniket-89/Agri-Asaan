begin;

create extension if not exists pgtap;

select plan(8);

-- Fixture ids use the cb... prefix.
insert into auth.users (id, aud, role, email)
values
  ('cb000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'onboard-owner@example.test'),
  ('cb000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'onboard-admin@example.test');

insert into public.platform_staff (user_id, role, status)
values ('cb000000-0000-4000-8000-000000000001', 'platform_owner', 'active');

-- How many crops the standard list has, read from an organization created
-- directly (as a migration or seed would).
insert into public.organizations (id, name, slug, organization_type)
values ('cb100000-0000-4000-8000-000000000001', 'Onboarding Direct', 'onboarding-direct', 'customer');

select ok(
  (select count(*) from public.tenant_crops where tenant_id = 'cb100000-0000-4000-8000-000000000001') >= 40,
  'a new organization gets the standard crop list'
);
select is(
  (
    select array_agg(code order by code)
    from public.tenant_crops
    where tenant_id = 'cb100000-0000-4000-8000-000000000001' and code in ('wheat', 'paddy', 'other')
  ),
  array['other', 'paddy', 'wheat'],
  'the list includes wheat, paddy and other'
);
select is(
  (
    select count(*)::integer
    from public.tenant_crops
    where tenant_id = 'cb100000-0000-4000-8000-000000000001' and category = 'other' and code <> 'other'
  ),
  0,
  'standard crops keep their groups'
);

-- Provisioning through the platform RPC, as the platform owner.
set local role authenticated;
set local "request.jwt.claim.sub" = 'cb000000-0000-4000-8000-000000000001';
select ok(
  public.provision_customer_organization(
    'Onboarding Customer', 'onboarding-customer', 'customer',
    'onboard-admin@example.test', null, null, array['crop_monitoring']
  ) is not null,
  'the platform owner provisions an organization'
);
reset role;

select is(
  (
    select count(*)::integer
    from public.tenant_crops as crop
    join public.organizations as organization on organization.id = crop.tenant_id
    where organization.slug = 'onboarding-customer'
  ),
  (select count(*)::integer from public.tenant_crops where tenant_id = 'cb100000-0000-4000-8000-000000000001'),
  'a provisioned organization gets the same standard list'
);

-- The new organization's admin reads its crops; another organization's
-- crops stay out of reach.
set local role authenticated;
set local "request.jwt.claim.sub" = 'cb000000-0000-4000-8000-000000000002';
select ok(
  (select count(*) from public.tenant_crops) > 0,
  'the new organization admin can read their crop list'
);
select is(
  (
    select count(*)::integer
    from public.tenant_crops
    where tenant_id = 'cb100000-0000-4000-8000-000000000001'
  ),
  0,
  'the admin cannot read another organization''s crops'
);
reset role;

select is(
  has_function_privilege('authenticated', 'public.seed_standard_crops()', 'execute'),
  false,
  'clients cannot call the crop-seeding trigger function'
);

select * from finish();
rollback;
