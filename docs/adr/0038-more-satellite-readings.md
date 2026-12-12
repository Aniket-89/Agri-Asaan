# 0038. More satellite readings per field

- Status: Accepted (owner decisions, 2026-12-12)
- Date: 2026-12-12

## Context

Crop monitoring showed NDVI, NDRE and NDMI per field and per 10 m pixel
(ADR 0025, ADR 0026). The owner asked for every further reading the free
Sentinel-2 imagery allows. AGENTS.md lists "additional vegetation metrics
beyond the MVP workflow" as V1; the owner's request moves them into the
current scope.

## Decision

- **Six more indices**, computed by the worker per pixel and as field
  means, from four more bands of the same scenes (B02, B03, B07, B12):
  - EVI2: vigour in dense crops, where NDVI levels off.
  - MSAVI2: vigour early in the season, less thrown by bare soil.
  - GNDVI and the red-edge chlorophyll index (CIre, B07 / B05 - 1):
    chlorophyll and nitrogen.
  - NDWI (green against near-infrared): standing water.
  - NBR (B8A against B12): burnt stubble and residue.
- **True-colour photo**: a 0-255 display colour per pixel from B04, B03,
  B02, kept even under cloud, since the cloud is what the satellite saw.
- **Readings derived in the app**, with no extra imagery:
  - Weak patches: pixels more than 0.1 NDVI under the field's own median,
    as a map layer with their share of the field. Relative to the field, so
    it works for any crop and stage.
  - Drop alert: NDVI fell by 0.08 or more since the previous clear pass
    within 30 days, on the field page and the farmer's home card. Worded
    as a prompt to look, never as a diagnosis.
  - Scan confidence: the share of clear sky behind each reading.
  - Crop stage: days since the latest recorded sowing (within 240 days)
    and whether NDVI is rising, steady or falling over at least 8 days.
- **Storage**: one migration adds six nullable mean columns with range
  checks, all six present or none, and none on cloudy passes. No RLS or
  grant changes: existing table grants and row policies already cover new
  columns. Pixel files move to version 2; the app still reads version 1.
- **Versioning**: processing version `s2c1-l2a-v4`. The worker counts only
  passes of its own version as done, so its next runs reprocess each
  field's last 60 days (`BACKFILL_DAYS`) as new, append-only v4 rows. The
  app reads v4 and v3 and shows v4 where a pass has both.
- **Screen**: map layers grouped by what they tell a farmer (growth,
  nitrogen, water, burning, photo), then the readings within the group.
  Water and burning use their own words for the three bands instead of
  healthy / watch / stressed.

## Alternatives

- **MSI** (B11 / B8A): left out; it measures what NDMI already shows.
- **Thermal imagery**: pixels of about 100 m, larger than most fields.
- **Radar (Sentinel-1)**: sees through monsoon cloud and shows flooding,
  but needs a separate pipeline. Deferred to its own plan and ADR.
- **Comparison with similar fields in the village**: needs a privileged
  aggregate over other farmers' fields. Deferred to its own change with
  security review and pgTAP tests.
- **Updating old rows with the new means**: rejected; observations are
  append-only (AGENTS.md 5.14).

## Consequences

- Each scan reads nine bands instead of five, so scans take longer.
- Until the worker has reprocessed a field, the new layers say the reading
  is not available yet for that pass.
- Thresholds for the new indices are rough, crop-agnostic guides for a
  demo, like the existing ones.
