# 0033. Sowing records for a field

- Status: Accepted (owner decisions, 2026-12-03)
- Date: 2026-12-03

## Context

The owner asked to record, when adding a field, when the crop was sown,
which variety, and what was applied at sowing (backlog item 3). A field is
sown again every season, so these details belong to a sowing, not to the
field. They give context to crop-health readings and spray bookings.

## Decision

- A tenant-owned table, `field_sowings`, one row per sowing: crop, sowing
  date, optional variety, and four optional input boxes (seed treatment,
  basal fertiliser, manure or compost, other) written as the farmer says
  them, for example "DAP 50 kg per acre". Owner's choice: a box per input
  type rather than structured rows or a single note.
- Past seasons are kept. Composite foreign keys tie a sowing to a field and
  to a crop of the same tenant. A trigger refuses future dates (one day of
  slack), stamps `created_by`, and caps a field at 100 sowings. The id is
  generated on the form so a repeated submit records one sowing.
- **The latest sowing sets the field's current crop** (owner's choice). A
  trigger, running as the caller, sets `fields.crop_id` in the same
  transaction when the new sowing is the latest (newest date, then most
  recently recorded). Recording an older season leaves the crop alone;
  deleting the latest sowing hands the crop back to the sowing now latest.
  Bookings keep their own crop snapshot, so past bookings do not change.
- Rows are added or deleted, never edited: a wrong record is deleted and
  recorded again, so the crop rule only has to handle insert and delete.
- Access follows the field, the same rule as soil tests (ADR 0029): anyone
  who can read the field reads its sowings (not pilots); `can_edit_field`
  (the `fields_update` rule) decides who may add or delete.
- The season label is worked out from the date in the app, not stored
  (owner's choice): June to October Kharif, November to March Rabi (shown as
  "2025–26"), April and May Zaid.
- The add-field form has an optional, folded "Sowing details" section that
  uses the field's crop (owner's choice: optional). It is checked before the
  field is added; if only the sowing step then fails, the field is kept and
  its page opens on the sowing form with the reason. The field page has a
  Sowing section: the current season in full, earlier seasons folded, and
  "Record a sowing" with a crop picker defaulting to the field's crop.

## Alternatives

- Sowing columns on `fields`: rejected, a field is sown every season and the
  history would be lost.
- A stored season column or a season picker: rejected by the owner; the date
  already says it.
- Structured input rows (type, product, quantity, unit): rejected by the
  owner for now as slower on a phone; the free-text boxes can be migrated if
  analysis needs it.

## Consequences

- One migration, `20261206100000_field_sowings.sql`, to run on hosted
  databases. pgTAP tests cover the farmer, a mitra inside and outside their
  villages, a pilot, another tenant, anonymous access, a foreign crop,
  future dates, and the crop rule on insert and delete.
- Editing a field's crop directly is still possible and is not recorded as a
  sowing; the next sowing recorded as latest overrides it.
