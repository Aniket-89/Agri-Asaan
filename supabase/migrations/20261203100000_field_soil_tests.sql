-- Soil tests for a field (ADR 0029): the values of a lab report, in the
-- shape of India's Soil Health Card, with an optional photo or PDF of the
-- report in the private `soil-reports` bucket.
--
-- Read: anyone who can read the field (fields RLS), so the farmer and the
-- staff who manage them; pilots cannot read fields and see nothing.
-- Write: whoever may edit the field: staff who manage the farmer (mitra in
-- their villages, regional and organisation admins) or the farmer for their
-- own fields, the same rule as fields_update.

-- ── Table ──────────────────────────────────────────────────────────────────

create table public.field_soil_tests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  field_id uuid not null,
  tested_on date not null,
  lab_name text,
  sample_id text,
  -- Soil Health Card parameters, all optional. Units in the column names.
  ph numeric(4, 2),
  ec_ds_m numeric(6, 2),
  organic_carbon_pct numeric(5, 2),
  nitrogen_kg_ha numeric(7, 1),
  phosphorus_kg_ha numeric(7, 1),
  potassium_kg_ha numeric(7, 1),
  sulphur_ppm numeric(7, 2),
  zinc_ppm numeric(7, 2),
  iron_ppm numeric(7, 2),
  copper_ppm numeric(7, 2),
  manganese_ppm numeric(7, 2),
  boron_ppm numeric(7, 2),
  -- `<tenant>/<field>/<uuid>.<ext>` in the soil-reports bucket.
  report_path text,
  created_by uuid,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint field_soil_tests_field_same_tenant
    foreign key (tenant_id, field_id) references public.fields (tenant_id, id) on delete cascade,
  constraint field_soil_tests_tested_on_range check (tested_on >= date '1990-01-01'),
  constraint field_soil_tests_lab_name check (
    lab_name is null or (btrim(lab_name) <> '' and char_length(lab_name) <= 120)
  ),
  constraint field_soil_tests_sample_id check (
    sample_id is null or (btrim(sample_id) <> '' and char_length(sample_id) <= 60)
  ),
  constraint field_soil_tests_value_ranges check (
    (ph is null or ph between 0 and 14)
    and (ec_ds_m is null or ec_ds_m between 0 and 100)
    and (organic_carbon_pct is null or organic_carbon_pct between 0 and 20)
    and (nitrogen_kg_ha is null or nitrogen_kg_ha between 0 and 5000)
    and (phosphorus_kg_ha is null or phosphorus_kg_ha between 0 and 1000)
    and (potassium_kg_ha is null or potassium_kg_ha between 0 and 5000)
    and (sulphur_ppm is null or sulphur_ppm between 0 and 1000)
    and (zinc_ppm is null or zinc_ppm between 0 and 100)
    and (iron_ppm is null or iron_ppm between 0 and 1000)
    and (copper_ppm is null or copper_ppm between 0 and 100)
    and (manganese_ppm is null or manganese_ppm between 0 and 1000)
    and (boron_ppm is null or boron_ppm between 0 and 100)
  ),
  constraint field_soil_tests_has_a_value check (
    num_nonnulls(
      ph, ec_ds_m, organic_carbon_pct, nitrogen_kg_ha, phosphorus_kg_ha, potassium_kg_ha,
      sulphur_ppm, zinc_ppm, iron_ppm, copper_ppm, manganese_ppm, boron_ppm
    ) > 0
  ),
  constraint field_soil_tests_report_path check (
    report_path is null
    or (
      report_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|jpg|jpeg|png|webp)$'
      and split_part(report_path, '/', 1) = tenant_id::text
      and split_part(report_path, '/', 2) = field_id::text
    )
  )
);

create index field_soil_tests_field_date_idx
  on public.field_soil_tests (tenant_id, field_id, tested_on desc);

-- Who added the test is stamped, not taken from the client; a test cannot be
-- dated in the future (one day of slack for time zones), and a field keeps
-- at most 100 tests so the table cannot be filled.
create or replace function public.stamp_field_soil_test()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tested_on > (timezone('utc', now()))::date + 1 then
    raise exception 'soil test date cannot be in the future' using errcode = '23514';
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_at := timezone('utc', now());
    if (select count(*) from public.field_soil_tests where field_id = new.field_id) >= 100 then
      raise exception 'a field can keep at most 100 soil tests' using errcode = '23514';
    end if;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create trigger field_soil_tests_stamp
before insert or update on public.field_soil_tests
for each row execute function public.stamp_field_soil_test();

-- ── Access ─────────────────────────────────────────────────────────────────

-- Whether the caller may edit a field: the same rule as fields_update.
create or replace function public.can_edit_field(p_tenant_id uuid, p_field_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.fields as field
    where field.id = p_field_id
      and field.tenant_id = p_tenant_id
      and (public.can_manage_farmer(field.farmer_id) or public.is_own_farmer(field.farmer_id))
  );
$$;

revoke execute on function public.can_edit_field(uuid, uuid) from public, anon;
grant execute on function public.can_edit_field(uuid, uuid) to authenticated;

alter table public.field_soil_tests enable row level security;

revoke all on public.field_soil_tests from public, anon, authenticated;
grant select, delete on public.field_soil_tests to authenticated;
grant insert (
  id, tenant_id, field_id, tested_on, lab_name, sample_id, ph, ec_ds_m, organic_carbon_pct,
  nitrogen_kg_ha, phosphorus_kg_ha, potassium_kg_ha, sulphur_ppm, zinc_ppm, iron_ppm,
  copper_ppm, manganese_ppm, boron_ppm, report_path
) on public.field_soil_tests to authenticated;
grant update (
  tested_on, lab_name, sample_id, ph, ec_ds_m, organic_carbon_pct, nitrogen_kg_ha,
  phosphorus_kg_ha, potassium_kg_ha, sulphur_ppm, zinc_ppm, iron_ppm, copper_ppm,
  manganese_ppm, boron_ppm, report_path
) on public.field_soil_tests to authenticated;

-- Reading follows the field (fields RLS applies inside the subquery).
create policy field_soil_tests_select on public.field_soil_tests
for select to authenticated
using (
  exists (
    select 1 from public.fields as field
    where field.id = field_soil_tests.field_id
      and field.tenant_id = field_soil_tests.tenant_id
  )
);

create policy field_soil_tests_insert on public.field_soil_tests
for insert to authenticated
with check (public.can_edit_field(tenant_id, field_id));

create policy field_soil_tests_update on public.field_soil_tests
for update to authenticated
using (public.can_edit_field(tenant_id, field_id))
with check (public.can_edit_field(tenant_id, field_id));

create policy field_soil_tests_delete on public.field_soil_tests
for delete to authenticated
using (public.can_edit_field(tenant_id, field_id));

-- ── Report files ───────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public)
values ('soil-reports', 'soil-reports', false)
on conflict (id) do nothing;

-- Limits are Storage columns; guarded as in the brand-assets migration.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'storage' and table_name = 'buckets' and column_name = 'allowed_mime_types'
  ) then
    execute $sql$
      update storage.buckets
      set file_size_limit = 10485760,
          allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
      where id = 'soil-reports'
    $sql$;
  end if;
end;
$$;

-- Paths are `<tenant>/<field>/<uuid>.<ext>`. Reading follows the field;
-- uploading and deleting follow the edit rule. No updates: a replaced
-- report is a new file.
create policy soil_reports_select on storage.objects
for select to authenticated
using (
  bucket_id = 'soil-reports'
  and exists (
    select 1 from public.fields as field
    where field.tenant_id::text = split_part(objects.name, '/', 1)
      and field.id::text = split_part(objects.name, '/', 2)
  )
);

create policy soil_reports_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'soil-reports'
  and objects.name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|jpg|jpeg|png|webp)$'
  and public.can_edit_field(
    split_part(objects.name, '/', 1)::uuid,
    split_part(objects.name, '/', 2)::uuid
  )
);

create policy soil_reports_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'soil-reports'
  and objects.name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|jpg|jpeg|png|webp)$'
  and public.can_edit_field(
    split_part(objects.name, '/', 1)::uuid,
    split_part(objects.name, '/', 2)::uuid
  )
);
