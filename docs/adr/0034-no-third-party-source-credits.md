# 0034. No third-party source names or credits in the app

- Status: Accepted (owner decision, 2026-12-03)
- Date: 2026-12-03

## Context

The app is demonstrated and licensed under customers' own brands. The owner
asked that it not mention any third-party source anywhere: satellite data,
map imagery and tiles, or weather.

Several of those mentions were credits the providers' free terms require:

- Esri World Imagery (ADR 0027): "Powered by Esri" and the data sources.
- OpenStreetMap data behind the street map (OpenFreeMap style): ODbL
  attribution.
- Open-Meteo weather (ADR 0030): CC BY 4.0 attribution.
- Copernicus Sentinel-2 data: a source notice when derived data is shown to
  the public.

The owner was told that removing these breaks those terms and chose to
remove them anyway.

## Decision

- No user-facing text names a data or map provider. Crop health says
  "satellite" instead of "Sentinel-2"; the dashboard card's source badge
  reads "Satellite".
- Maps are created with `attributionControl: false`, and the separate
  "Powered by Esri" label is gone.
- The weather panel has no credit line.
- Provider names stay in code, comments, configuration and docs, which users
  do not see.

## Consequences

- The app is outside the free-use terms of Esri, OpenStreetMap/OpenFreeMap,
  Open-Meteo and Copernicus. Possible results include losing access to a
  service (blocked key or tiles) or a takedown request. Before production,
  either get paid licences or written permissions that allow hiding the
  credits, replace the providers, or restore the credits.
- Pilots' "open in map" link on My jobs still opens openstreetmap.org; it is
  a link, not a credit, and was left as it is.
