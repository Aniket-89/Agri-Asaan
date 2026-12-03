# 0027. Satellite imagery on maps, and drawing fields when adding them

- Status: Accepted (owner decisions, 2026-11-29)
- Date: 2026-11-29
- Amends: ADR 0016 (maps), ADR 0025 (drawn boundaries)

## Context

The owner requires a satellite view on the maps, "the way QGroundControl
does it", and wants farmers to mark a new field with either a pin or its
boundary, to fix the boundary later, and to drag its corners.

QGroundControl requests Google and Bing tiles directly, without a key. That
breaks Google's terms (imagery only through the paid Map Tiles API with a
key) and Bing's free service is being retired, so it is not usable in a
commercial web app. Esri World Imagery, another QGroundControl provider, has
a supported route.

## Decision

- **Imagery:** Esri World Imagery as raster tiles under the street map's
  labels, so place and road names stay readable. The owner chose it over
  Google (billing account) and Mapbox.
  - With `NEXT_PUBLIC_ARCGIS_API_KEY` (an ArcGIS Location Platform key with
    the Basemaps permission), tiles come from Esri's keyed basemap service.
    The key is a public browser key, restricted to the app's addresses in
    the ArcGIS dashboard; it is not a secret.
  - Without a key, local development uses Esri's public tile address, which
    Esri allows only for non-commercial use; production shows the street map
    only.
  - The "Powered by Esri" attribution stays visible on every map.
    (Superseded by ADR 0034: maps show no credits.)
  - Tiles stop at zoom 18 and are stretched beyond it, because deeper rural
    imagery is patchy and Esri shows a placeholder where it has none.
- **Map/Satellite switch** on every map. Satellite is the default where land
  is marked or read (adding a field, the boundary editor, crop health);
  overview maps of many fields start on the street map.
- **Boundary editor:** tap corners in order; drag any corner; drag or tap
  the dot in the middle of a side to add a corner; Undo steps back through
  every change. A "my location" button centres the map on the phone.
  The same checks as before run while editing; the database checks again.
- **Adding a field:** the farmer (or staff) chooses **Drop a pin** (tap,
  drag, GPS or typed coordinates, as before) or **Draw boundary**. The
  boundary stays optional. A drawn field's pin is the boundary's centre,
  which satisfies the 500 m rule. The field is inserted, then the boundary
  is saved through `set_field_boundary`, so RLS and the database checks are
  unchanged. If only the boundary fails, the field exists and the farmer
  lands on its boundary page with an explanation. Boundaries can still be
  drawn or changed later from the field page.

No migration, RLS or auth change.

## Alternatives considered

- **Google satellite:** the imagery farmers know, but needs a billing
  account; costs past the free allowance.
- **Mapbox satellite:** free to 50,000 loads a month, but another account
  and token for similar imagery.
- **Keyless Esri in production:** what QGroundControl effectively does;
  not licensed for commercial use.
- **Insert field and boundary in one database call:** atomic, but needs a
  new RPC and migration; the two-step save reuses the checked RPC and the
  failure case is recoverable.

## Consequences

- The ArcGIS free tier covers the pilot; usage should be watched in the
  ArcGIS dashboard, and a spending limit set before launch.
- Imagery dates vary by place (often one to three years old); it shows field
  edges, not current crop condition. Crop health still comes from
  Sentinel-2 (ADR 0026).
- Satellite view still downloads the street map's vector tiles for labels.
