# 0028. Pilot drone survey (demo): multispectral GeoTIFF in the browser

- Status: Accepted (owner decisions, 2026-11-29)
- Date: 2026-11-29

## Context

The owner wants pilots to be able to load a GeoTIFF captured by a
multispectral drone for more detailed crop monitoring than Sentinel-2's
10 m pixels. It only has to work for the demo, with fake data; nothing has
to be stored or processed on a server.

## Decision

- A pilot-only page, `/dashboard/fields/[id]/drone-survey`, linked from each
  field on the pilot's jobs. It is always on for pilots (no feature flag, by
  the owner's choice) and returns 404 for every other role.
- The field is taken from the pilot's own jobs (`list_my_jobs`), so a pilot
  can only open fields they are booked to spray. Pilots cannot read the
  `fields` table, and this feature does not change that; no RLS, schema or
  storage changes.
- The browser reads the file with `geotiff` (MIT), downsampled to at most
  900 px a side, and computes NDVI (red, NIR) and NDRE (red edge, NIR) per
  pixel. Band order comes from the band count: 5 bands as MicaSense
  RedEdge-MX / DJI P4 Multispectral (B, G, R, RE, NIR), 4 bands as Parrot
  Sequoia (G, R, RE, NIR). Health zones use the same thresholds as the
  satellite screens.
- A job carries the field's pin and acres, not its boundary, so the image is
  laid as a square of the field's area centred on the pin. The page says so.
- Nothing is uploaded or saved; reloading clears it. The page is labelled as
  a demo.
- A synthetic five-band sample, `apps/web/public/demo/drone-survey-sample.tif`
  (made by `services/worker/scripts/make_drone_sample.py`), lets anyone try
  it without a drone file. It depicts no real farm.

## Alternatives

- Store uploads in Supabase Storage and process them in the Python worker:
  the real design, but a storage bucket, policies, a table and a job queue
  are more than a demo needs.
- Parse TIFF by hand: fragile across compression and layouts; `geotiff` is
  the standard browser reader.

## Consequences

- One new browser dependency, loaded only on this page.
- Not a real workflow: no history, no georeferenced placement, no
  radiometric calibration. Replacing it with stored, processed surveys needs
  its own ADR.
