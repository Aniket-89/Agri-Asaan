-- Sowing records for a field (ADR 0033): what was sown, when, which variety,
-- and what was applied at sowing. A field is sown again every season, so
-- each sowing is a new row and past seasons are kept.
--
-- Read: anyone who can read the field (fields RLS), so the farmer and the
-- staff who manage them; pilots cannot read fields and see nothing.
-- Write: whoever may edit the field (can_edit_field, the fields_update
-- rule). Rows are added or deleted, never edited: a wrong record is deleted
-- and recorded again.
--
-- The latest sowing sets the field's current crop (fields.crop_id), which
-- bookings and crop monitoring use; deleting it hands the crop back to the
-- sowing now latest. Bookings keep their own crop snapshot,
-- so past bookings do not change.

-- ── Table ──────────────────────────────────────────────────────────────────

create table public.field_sowings (
  -- Client-generated on the form so a repeated submit cannot add it twice.
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  field_id uuid not null,
  crop_id uuid not null,
  sown_on date not null,
  variety text,
  -- What was applied at sowing, as the farmer writes it ("DAP 50 kg/acre").
  seed_treatment text,
  basal_fertiliser text,
  manure text,
  other_inputs text,
  created_by uuid,
  created_at timestamptz not null default timezone('utc', now()),
  constraint field_sowings_field_same_tenant
    foreign key (tenant_id, field_id) references public.fields (tenant_id, id) on delete cascade,
  constraint field_sowings_crop_same_tenant
    foreign key (tenant_id, crop_id) references public.tenant_crops (tenant_id, id),
  constraint field_sowings_sown_on_range check (sown_on >= date '1990-01-01'),
  constraint field_sowings_variety check (
    variety is null or (btrim(variety) <> '' and char_length(variety) <= 80)
  ),
  constraint field_sowings_inputs check (
    (seed_treatment is null or (btrim(seed_treatment) <> '' and char_length(seed_treatment) <= 200))
    and (basal_fertiliser is null or (btrim(basal_fertiliser) <> '' and char_length(basal_fertiliser) <= 200))
    and (manure is null or (btrim(manure) <> '' and char_length(manure) <= 200))
    and (other_inputs is null or (btrim(other_inputs) <> '' and char_length(other_inputs) <= 200))
  )
);

create index field_sowings_field_date_idx
  on public.field_sowings (tenant_id, field_id, sown_on desc, created_at desc);
create index field_sowings_crop_idx on public.field_sowings (tenant_id, crop_id);

-- Who recorded the sowing is stamped, not taken from the client; a sowing
-- cannot be dated in the future (one day of slack for time zones), and a
-- field keeps at most 100 sowings so the table cannot be filled.
create or replace function public.stamp_field_sowing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sown_on > (timezone('utc', now()))::date + 1 then
    raise exception 'sowing date cannot be in the future' using errcode = '23514';
  end if;
  if (select count(*) from public.field_sowings where field_id = new.field_id) >= 100 then
    raise exception 'a field can keep at most 100 sowings' using errcode = '23514';
  end if;
  new.created_by := auth.uid();
  new.created_at := timezone('utc', now());
  return new;
end;
$$;

create trigger field_sowings_stamp
before insert on public.field_sowings
for each row execute function public.stamp_field_sowing();

-- The latest sowing sets the field's current crop, in the same transaction.
-- Latest means the newest sowing date; on the same date, the one recorded
-- last. Recording an older season leaves the crop alone; deleting the latest
-- sowing hands the crop back to the one now latest (none left: unchanged).
-- Runs as the caller, so the fields_update policy applies; the insert and
-- delete policies already required the same edit right.
create or replace function public.apply_latest_sowing_crop()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_row public.field_sowings := case when tg_op = 'INSERT' then new else old end;
  v_crop uuid;
begin
  -- Only the latest sowing (the new one, or the one just deleted) matters.
  if exists (
    select 1 from public.field_sowings as other
    where other.field_id = v_row.field_id
      and other.id <> v_row.id
      and (other.sown_on, other.created_at) > (v_row.sown_on, v_row.created_at)
  ) then
    return null;
  end if;

  if tg_op = 'INSERT' then
    v_crop := new.crop_id;
  else
    select other.crop_id into v_crop
    from public.field_sowings as other
    where other.field_id = old.field_id
    order by other.sown_on desc, other.created_at desc
    limit 1;
  end if;

  if v_crop is not null then
    update public.fields
    set crop_id = v_crop,
        updated_at = timezone('utc', now())
    where id = v_row.field_id
      and tenant_id = v_row.tenant_id
      and crop_id is distinct from v_crop;
  end if;
  return null;
end;
$$;

create trigger field_sowings_apply_crop
after insert or delete on public.field_sowings
for each row execute function public.apply_latest_sowing_crop();

-- ── Access ─────────────────────────────────────────────────────────────────

alter table public.field_sowings enable row level security;

revoke all on public.field_sowings from public, anon, authenticated;
grant select, delete on public.field_sowings to authenticated;
grant insert (
  id, tenant_id, field_id, crop_id, sown_on, variety, seed_treatment, basal_fertiliser, manure,
  other_inputs
) on public.field_sowings to authenticated;

-- Reading follows the field (fields RLS applies inside the subquery).
create policy field_sowings_select on public.field_sowings
for select to authenticated
using (
  exists (
    select 1 from public.fields as field
    where field.id = field_sowings.field_id
      and field.tenant_id = field_sowings.tenant_id
  )
);

create policy field_sowings_insert on public.field_sowings
for insert to authenticated
with check (public.can_edit_field(tenant_id, field_id));

create policy field_sowings_delete on public.field_sowings
for delete to authenticated
using (public.can_edit_field(tenant_id, field_id));
