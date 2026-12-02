# 0026. Real Sentinel-2 crop monitoring: the satellite worker

- Status: Accepted (owner decisions, 2026-11-27)
- Date: 2026-11-27
- Supersedes: the simulated data in ADR 0025

## Context

ADR 0025 built crop monitoring on simulated data. The owner asked for real
satellite imagery, and decided:

1. **Host:** GitHub Actions on a schedule, with a manual "run now".
2. **Database access:** a dedicated, limited Postgres role, not the
   service-role key.
3. **Pixels:** real per-pixel maps in a private Storage bucket.
4. **Simulation:** stop it and delete the simulated rows.

AGENTS.md requires an ADR for worker hosting and significant dependencies.

## Decision

- **Data:** Sentinel-2 L2A from **Earth Search v1** (Element 84's public
  STAC catalogue of the AWS open data copy). No account or key. Bands: B04
  red and B08 NIR (10 m), B05 red edge and B11 SWIR (20 m, resampled to the
  10 m grid), and the SCL scene classification (20 m) for cloud masking.
  Reflectance = DN × scale + offset from each asset's `raster:bands`
  (processing baseline 04.00 and later carry an offset).
- **Processing** (`services/worker`, Python 3.12):
  - For each active field with a boundary, find passes since the last stored
    one; a new boundary gets the last 60 days (`BACKFILL_DAYS`).
  - Read only the window around the field from the cloud-optimised GeoTIFFs.
  - Clear pixels are SCL vegetation, bare soil, water and unclassified;
    everything else (cloud, shadow, cirrus, snow, no data) is masked.
  - The cloud share is measured over the field's own pixels: 60% or more (or
    fewer than 3 clear pixels) is `cloudy` with no values; 20% or more is
    `partly_cloudy`; otherwise `good`.
  - NDVI, NDRE and NDMI means use clear pixels at least half inside the
    boundary.
  - Each pass stores one `field_observations` row (source
    `sentinel-2-l2a`, processing version `s2-l2a-v1`) and, unless cloudy,
    a pixel file: every 10 m pixel clipped to the boundary, in lng/lat, with
    its three values (null where masked). About 25 KB for a 3.5-acre field.
  - Neighbouring tiles of one acquisition are stored once. One failing field
    is recorded in `field_scan_status` and never stops the others. Farmers
    can read that table, so it stores only a fixed category (such as
    `storage_failed`); the full error stays in the worker log. Logs carry
    field ids, never coordinates.
- **Running:** `.github/workflows/crop-scan.yml` builds the worker image and
  runs one scan every 3 hours (minute 17) and on demand. The run is skipped
  until its secrets exist. CI checks the worker (ruff, mypy, pytest) and
  builds the image on every pull request. No Docker Compose or Redis: the
  worker is a one-shot job, not a service.
- **Database access:** the `crop_worker` role, created without login. An
  operator enables login with a password on each hosted project. Its column
  grants and policies allow only:
  - reading id, tenant and boundary of active fields that have one
  - inserting Sentinel-2 observations for those fields (and reading them)
  - writing `field_scan_status`

  It cannot read farmers, names, phones, bookings or users, change or delete
  observations, change boundaries, or use the Storage tables. It works across
  tenants by design: it is a system process that sees only geometry.

- **Storage:** the private `field-rasters` bucket, paths
  `<tenant>/<field>/<UTC time>-s2-l2a-v1.json`. Users can read a file only
  when they can read its field. The worker uploads with a Storage S3 access
  key, because Storage does not accept a database login. That key can reach
  every bucket (including brand assets), but no database table. It lives
  only in GitHub secrets.
- **App:** the dashboard card and field page draw the real pixels (grey
  where masked) and show the source, processing version, cloud share and
  age. A field waiting for its first scan says so, with the last check time.
- **Simulation removed:** the trigger is dropped, simulated rows are deleted,
  and the source check now accepts only `sentinel-2-l2a`.

## Alternatives considered

- **Microsoft Planetary Computer:** the same imagery, but asset URLs must be
  signed with short-lived tokens. Earth Search needs nothing.
- **Always-on host (Fly.io, Render):** results within minutes instead of
  hours, but a new account, secret store and cost. Revisit if farmers need
  near-instant first results.
- **Service-role key for the worker:** simpler, but a leak would expose
  every table and bypass RLS.
- **Field averages only:** no Storage key needed, but the map would not be
  real.

## Consequences

- **Delay:** a new boundary shows "waiting" until the next run, at most
  about 3 hours (GitHub may delay scheduled runs at busy times). Passes
  arrive every few days (three Sentinel-2 satellites), usually within a day
  of acquisition.
- **Resolution:** 10 m pixels (about 40 per acre); small fields look blocky,
  and edge pixels mix in roads or neighbours.
- **Clouds:** the monsoon months will have many cloudy passes; screens say
  so rather than guessing.
- **Thresholds:** health labels still use ADR 0025's rough, crop-agnostic
  thresholds.
- **Operations:** if the scan fails for every field the workflow fails and
  GitHub emails the repository owner. Scheduled workflows are paused after
  60 days without repository activity.
- **Manual setup per hosted project:** the `crop_worker` password, a Storage
  S3 key, and the GitHub secrets and variables.

## Amendment (2026-12-02): reflectance fix and processing version `s2c1-l2a-v2`

Readings were higher than other Sentinel-2 apps showed for the same field
and date. Earth Search's older `sentinel-2-l2a` collection stores values
with the L2A offset of −1000 already removed, but its metadata still gives
an offset of −0.1, so the worker subtracted it twice. Red reflectance came
out near zero and NDVI was inflated (0.58 instead of 0.18 for the demo
field on 24 November 2026, checked against Collection 1 on three passes).

- **Data:** the worker reads `sentinel-2-c1-l2a` (Collection 1), whose
  values and metadata agree. Asset names are the same.
- **Bands:** NDRE and NDMI use the narrow NIR band B8A, the usual
  Sentinel-2 forms: NDRE = (B8A − B05) / (B8A + B05), NDMI = (B8A − B11) /
  (B8A + B11). NDVI is unchanged: (B08 − B04) / (B08 + B04).
- **Cloud mask:** clear pixels are SCL vegetation, bare soil and water.
  Unclassified pixels (often haze) are masked, and so is a 20 m ring round
  cloud, cirrus and cloud shadow, which SCL tends to under-mark.
- **Field means:** pixels wholly inside the boundary, so roads and bunds
  do not dilute them. A field with fewer than 6 such clear pixels falls back
  to pixels at least half inside. The map still shows every edge pixel.
- **Re-processing:** new rows and pixel files carry processing version
  `s2c1-l2a-v2`. The worker looks for new passes only among rows of its own
  version, so its next run re-processes the 60-day backfill window. Old rows
  stay (observations are never changed or deleted) but the app shows only
  the current version.
- **Colours:** the NDVI ramp spans 0 to 1, the common absolute scale.
  Health thresholds are unchanged.

Readings can still differ from another app by a few hundredths: apps pick
different dates, masks and edge rules, and some stretch colours per field.

## Amendment (2026-12-02): re-scan when a boundary is redrawn

The worker searched only for passes newer than the last one stored, so a
redrawn field kept showing pixels cut to its old shape until a new pass
arrived, and the one-row-per-pass rule would have blocked a re-scan anyway.

- `fields.boundary_updated_at` is stamped by a trigger whenever the shape
  changes (not on other edits, and never by hand).
- Each observation stores `boundary_at`, the boundary it was cut to. The
  unique key adds it, and the worker's insert policy requires it to equal the
  field's current boundary time.
- The worker counts only readings of the current boundary when looking for
  new passes, so a redrawn field gets the 60-day backfill on the next run.
  Pixel files carry the boundary time in their name and are never
  overwritten.
- The app shows only readings of the current boundary; until the re-scan the
  field says it is waiting. Readings from before this change have no
  `boundary_at` and are hidden, so every field is re-scanned once.

## Amendment (2026-12-02): field means as crop apps report them (`s2c1-l2a-v3`)

Compared with a market Sentinel-2 app on one field (12 shared passes, Oct
to Nov 2026), readings rose and fell together but ours were 0.03 to 0.10
NDVI higher. The difference was only which pixels the average uses: it is
the plain mean of every pixel touching the boundary. With that rule the
worker matched it on all 12 passes (mean gap 0.003, largest 0.010). The
field was a narrow strip with 44% edge pixels, so wide fields differ less.

- **Field means** now average every clear pixel that touches the boundary,
  edge pixels counted fully. This replaces the "wholly inside" rule of the
  first amendment. Edge pixels mix in bunds and paths, so this reads a
  little lower than the crop alone, but it is what farmers compare against.
  The cloud share still uses pixels at least half inside. Processing
  version `s2c1-l2a-v3`; the next run re-processes every field.
- **NDVI colours** step in classes (brown, orange, yellow, light to dark
  green; 0.05 apart between 0.2 and 0.8) instead of blending, so
  neighbouring pixels stand apart. NDRE and NDMI keep their blended ramps.
  Health thresholds are unchanged.
- **Field page map:** pixels are drawn fully opaque, and the field fills
  about 60% of the map so each 10 m pixel is readable on a phone.

## Amendment (2026-12-02): no source line or estimate notice on the field page

By the owner's choice, the field page no longer shows the "Source: …"
line or the "These are estimates from satellite readings, not a
diagnosis" notice. The page still shows each pass's date (history cards),
cloudy passes, and a notice when data is stale, and labels stay worded as
observations (Healthy / Needs a look / Stressed), never as diagnoses. The
dashboard card still names the source. AGENTS.md is updated to match.
