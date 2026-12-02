-- Re-scan a field when its boundary is redrawn (ADR 0026 amendment).
--
-- Each observation records which boundary it was cut to (`boundary_at`, the
-- time that boundary was set). The worker treats readings of an older
-- boundary as missing, so a redrawn field gets its backfill window again,
-- and the app shows only readings of the current boundary. Old readings stay
-- (observations are append-only).
--
-- No RLS policy is loosened: the worker's insert check gets stricter, and
-- users cannot set boundary_updated_at directly (a trigger does).

-- ── Fields: when the boundary last changed ────────────────────────────────

alter table public.fields add column boundary_updated_at timestamptz;

update public.fields
set boundary_updated_at = updated_at
where boundary is not null;

alter table public.fields add constraint fields_boundary_time_set check (
  (boundary is null) = (boundary_updated_at is null)
);

create or replace function public.stamp_field_boundary()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.boundary is null then
    new.boundary_updated_at := null;
  elsif tg_op = 'INSERT'
     or old.boundary is null
     or not extensions.st_equals(new.boundary::extensions.geometry, old.boundary::extensions.geometry) then
    new.boundary_updated_at := clock_timestamp();
  else
    new.boundary_updated_at := old.boundary_updated_at;
  end if;
  return new;
end;
$$;

-- Fires on every insert or update so the column cannot be set by hand.
create trigger fields_stamp_boundary
before insert or update on public.fields
for each row execute function public.stamp_field_boundary();

-- ── Observations: which boundary they were cut to ─────────────────────────

-- Null on readings made before this migration: their boundary is unknown,
-- so they are never shown again and every field is re-scanned once.
alter table public.field_observations add column boundary_at timestamptz;

alter table public.field_observations drop constraint field_observations_unique;
alter table public.field_observations add constraint field_observations_unique
  unique nulls not distinct (field_id, observed_at, source, processing_version, boundary_at);

-- ── Worker access ─────────────────────────────────────────────────────────

grant select (boundary_updated_at) on public.fields to crop_worker;

-- The worker may only store readings cut to the field's current boundary.
drop policy field_observations_insert_crop_worker on public.field_observations;
create policy field_observations_insert_crop_worker on public.field_observations
for insert to crop_worker
with check (
  source = 'sentinel-2-l2a'
  and exists (
    select 1 from public.fields as field
    where field.id = field_observations.field_id
      and field.tenant_id = field_observations.tenant_id
      and field.boundary_updated_at = field_observations.boundary_at
  )
);
