# Product backlog

Features the owner has asked for, to be built later. Nothing here is
scheduled. Each item gets a plan (and an ADR where AGENTS.md requires one)
before work starts. Items marked **outside the MVP** need the owner's
explicit go-ahead to move into the current scope (AGENTS.md §13).

Added 2026-12-02.

## Farmer

### 1. Show the pilot's multispectral survey to the farmer and mitra

- **Ask:** the multispectral data a pilot loads for a field is not shown
  anywhere for the farmer or the mitra.
- **Today:** the pilot drone survey is a browser-only demo (ADR 0028). The
  GeoTIFF is read in the pilot's browser and nothing is uploaded or saved,
  so there is nothing to show anyone else.
- **Needs:** stored surveys: a Storage bucket and policies, a survey table
  (per field, capture date, pilot, processing version, append-only), server
  or worker processing (NDVI, NDRE, zones), and a viewer on the field page.
  Visibility rules for farmer, mitra and region managers. Replaces the
  ADR 0028 demo, so it needs its own ADR.
- **Scope:** a farmer-facing crop view is **outside the MVP** (farmer-facing
  crop reports).

### 2. Productivity map per field

- **Ask:** a productivity map on each farm.
- **Needs:** a definition first: relative vigour from the NDVI history
  (which zones are consistently stronger or weaker across passes), or yield
  data if any becomes available. Builds on the Sentinel-2 observations and,
  later, stored drone surveys (item 1).
- **Scope:** historical per-field trends and extra metrics are **V1**;
  showing it to farmers is **outside the MVP**.

### 3. Sowing details when adding a field

- **Ask:** record when the crop was sown, what was applied at sowing
  (seed treatment, basal fertiliser and so on) and the crop variety, while
  adding a field.
- **Needs:** per-season data, not per-field: a field is sown again every
  season, so this belongs in a crop-season record (field, crop, variety,
  sowing date, inputs) rather than columns on `fields`. Schema, RLS and
  pgTAP tests; the add-field form and field page; i18n for input names.
  Useful context for crop-health readings and spray bookings.
- **Status:** built 2026-12-03 (ADR 0033): `field_sowings`, an optional
  section on the add-field form, and a Sowing section on the field page.

### 4. AI chatbot

- **Ask:** an AI chatbot for farmers.
- **Needs:** purpose and limits first (app help, booking help, or crop
  advice), Hindi and English, which data it may read (only the caller's own,
  through RLS), cost and provider choice in an ADR, and care never to word
  answers as diagnoses.
- **Scope:** **outside the MVP** (AI crop diagnosis is out of scope, and an
  LLM provider is a significant new dependency).

## Regional admin

### 5. Pilot and drone details on click

- **Ask:** clicking a pilot or drone should show its details.
- **Needs:** pilot and drone detail pages (or panels) from the fleet list and
  assignments: profile and home region, status, upcoming and recent jobs,
  acres sprayed; for drones, UID, model, status and job history. Reads only
  data the regional admin can already see through RLS.
- **Scope:** fits the MVP (pilot and drone assignment).
- **Status:** built 2026-12-03: `/dashboard/fleet/pilots/[userId]` and
  `/dashboard/fleet/drones/[id]`. The pilot's phone is not shown: profile
  phones are hidden from other users
  (`20261121100200_restrict_profile_phone_visibility`); showing it would need
  an owner decision.

## Platform and white-label

### 6. Sign-in follows the organization's site

- **Ask:** on a company's site (for example Smart Crop Doctor's), only that
  company's accounts should be able to sign in; today any account signs in
  and lands in its own company's brand.
- **Needs:** a site-membership check at sign-in and when choosing the active
  organization; plan in ADR 0036.
- **Scope:** fits the MVP (white-label foundation). Touches auth.
- **Status:** on hold (owner, 2026-12-03). Tenant data is already isolated;
  until this is built, use demo accounts only on their own company's site.
