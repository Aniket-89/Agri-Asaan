# 0030. Field weather from Open-Meteo

- Status: Accepted (owner decisions, 2026-12-02)
- Date: 2026-12-02

## Context

Farmers want to see the weather at a field: wind speed, cloud and rain now,
and the trend over the next week. They use it to judge for themselves
whether a day suits spraying and whether bad weather is coming.

## Decision

- Forecasts come from [Open-Meteo](https://open-meteo.com/): hourly wind
  speed, gusts and direction, cloud cover, rain chance and rain, plus daily
  maxima and totals for 7 days. Times are in India time.
- The field page shows a weather panel to everyone who can open it (farmer,
  Mitra, admins). Pilots cannot open field pages, so they do not see it.
- **Numbers only, by the owner's choice.** There is no spray verdict or
  badge. Two plain notes mark forecast numbers worth noticing: heavy rain
  (10 mm or more in a day) and strong gusts (40 km/h or more). They state
  the forecast, not what to do.
- **Privacy:** the field's pin is rounded to 0.1° (about 10 km) before it is
  sent. The exact farm location never leaves the app, and nothing about the
  location is logged. Forecast models are coarser than that anyway, and
  nearby fields share a forecast.
- The server fetches the forecast (no browser call) and caches each rounded
  location for about an hour (`"use cache"`, `cacheLife("hours")`). Failures
  are not cached. If Open-Meteo cannot be reached within 8 seconds, the
  panel says so and the rest of the page is unaffected. The panel streams in
  its own Suspense boundary.
- **Licence:**
  - The free API is for non-commercial use only (fewer than 10,000 calls a
    day). It is used for the demo only.
  - Before production, a commercial Open-Meteo subscription is required.
    Setting `OPEN_METEO_API_KEY` switches to the commercial API
    (`customer-api.open-meteo.com`); `OPEN_METEO_BASE_URL` can override the
    address. Both are server-only.
  - The data is CC BY 4.0, so the panel always shows "Weather data by
    Open-Meteo.com" with a link. This is a licence requirement, separate from
    the owner's choice to keep source lines off the crop-health part of the
    page.
- No database tables: forecasts are not stored.

## Alternatives

- OpenWeatherMap, Tomorrow.io: need a key from day one, and their free tiers
  are smaller or also restricted.
- India Meteorological Department: no general public forecast API suited to
  per-field lookups.
- Self-hosting Open-Meteo (AGPL): no fees, but a large service with
  gigabytes of model data to keep current. Too much for the MVP.
- A spray suitability badge: considered and declined by the owner; farmers
  judge from the numbers.

## Consequences

- One external service on the field page; outages only blank the weather
  panel.
- A recurring cost appears at production (the commercial plan). Moving to it
  is a configuration change, not a code change.
- Storing forecasts or adding alerts (SMS, push) would need its own ADR;
  push and WhatsApp automation remain out of scope.
