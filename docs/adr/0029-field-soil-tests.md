# 0029. Soil tests for a field

- Status: Accepted (owner decisions, 2026-12-02)
- Date: 2026-12-02

## Context

The owner wants farmers and Mitras to record a field's lab soil test,
typically an Indian Soil Health Card, and optionally keep a photo or PDF of
the report. Satellite indices say nothing about nutrients; a soil test does.

## Decision

- A tenant-owned table, `field_soil_tests`, one row per test, tied to the
  field by a composite foreign key `(tenant_id, field_id)` with cascade.
- The Soil Health Card set of twelve values: pH, EC (dS/m), organic carbon
  (%), N, P, K (kg/ha), and S, Zn, Fe, Cu, Mn, B (ppm). Units are fixed in
  the column names. All are optional, but a test needs a date and at least
  one value. Range checks reject impossible numbers; a trigger refuses
  future dates (one day of slack), stamps `created_by`, and caps a field at
  100 tests.
- Access follows the field:
  - Read: anyone who can read the field (fields RLS). Pilots cannot read
    fields, so they see no soil tests.
  - Insert, update, delete: whoever may edit the field. That is the same rule
    as `fields_update`, `can_manage_farmer(farmer) or is_own_farmer(farmer)`,
    wrapped in `can_edit_field(tenant, field)`. In practice: the farmer for
    their own fields, a Mitra in their villages, and regional and
    organisation admins in their scope.
- Report files go in a private Storage bucket, `soil-reports`: JPEG, PNG,
  WebP or PDF, up to 10 MB, at `<tenant>/<field>/<uuid>.<ext>`. Storage
  policies use the same read and edit rules. Files are never updated in
  place: a replaced report is a new file, and the old one is deleted.
- The browser uploads the file directly to Storage under the user's own
  session, because Vercel limits a server request to 4.5 MB. The server
  action then saves the row with the file's path, checking that the path
  belongs to that field. If saving fails, the uploaded file is deleted.
- Reports open through a route that signs a five-minute link with the
  caller's session for each click, so Storage RLS decides every time.
- Each value is rated Low, Medium or High (or acidic/neutral/alkaline,
  deficient/sufficient) from the general Soil Health Card ranges. The page
  states that these are general ranges, not advice for a particular crop.
- Nothing reads the report file automatically. Extracting values with OCR
  or AI is out of scope, as AI diagnosis is for the MVP.

## Alternatives

- Upload through the server action: simpler, but limited to 4.5 MB on Vercel
  and doubles the transfer.
- A JSON column of values: flexible, but loses range checks and typed
  columns for a set of parameters that is standard and stable.
- Crop-specific fertiliser advice: needs agronomy rules per crop and region,
  and drifts towards diagnosis. Not in scope.

## Consequences

- One more table and bucket with RLS and pgTAP tests; no new dependency.
- The ratings are fixed in code (`modules/soil-tests/soil-params.ts`). Tenants
  that want other ranges would need configuration later.
- If an upload succeeds but the browser never submits the form (tab closed),
  the file stays orphaned in the bucket. It is private and small, and a
  cleanup job can be added if this ever matters.
