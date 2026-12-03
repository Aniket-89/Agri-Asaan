# 0035. Onboarding a new organization: crop list, crop-monitoring switch, demo script

- Status: Accepted (owner decisions, 2026-12-03)
- Date: 2026-12-03

## Context

AgriAsaan is being demonstrated under a second brand, Smart Crop Doctor. The
owner chose a separate organization on its own web address over renaming the
AgriAsaan one. Setting it up showed two gaps:

- A new organization started with no crops, so no field could be added until
  someone inserted a crop list by hand.
- The `crop_monitoring` feature switch was stored but never read: every
  organization saw crop monitoring whatever its setting.

## Decision

- **Standard crop list on creation.** An `AFTER INSERT` trigger on
  `organizations` (`seed_standard_crops`, security definer, empty
  `search_path`, not executable by clients) adds the standard Indian list from
  migration `20261201100000_indian_crop_list`. It writes only the new
  organization's rows. The organization can change its list afterwards.
- **Crop monitoring follows its switch.** `hasFeature(context, feature)` in the
  organizations module reads `organization_features` once per request; a
  missing row is off. Without `crop_monitoring` the app hides the farmer's
  crop-health cards, the field page's boundary prompt, scans and readings
  (the page keeps weather, sowings and soil tests, titled with the field's
  name), the pilot's drone survey and its link, and "Open crop health" links
  (they read "Open field"). Features stay presentation only: RLS protects the
  data either way (AGENTS.md 6.3).
- **Existing organizations keep crop monitoring.** The migration switches
  `crop_monitoring` on for every organization that exists, leaving any
  existing row as it is.
- **Demo organizations from a script.** `supabase/demo/smart-crop-doctor.sql`
  creates the Smart Crop Doctor organization with fake data mirroring the
  AgriAsaan demo: accounts, brand (name, colours, tagline, logo path), site
  hostnames, features, territory, farmers, fields, fleet, slots and
  bookings. The demo password is a placeholder edited before running, so no
  hosted password is committed. The logo file is uploaded to the
  `brand-assets` bucket separately and is not kept in the repository.

## Alternatives

- Renaming the AgriAsaan organization for the demo: rejected by the owner. It
  hides the white-label point, breaks AgriAsaan's own demo meanwhile, and
  mixes the two demos' data.
- Seeding crops inside `provision_customer_organization` only: rejected,
  since organizations created any other way (seed, scripts) would still
  start empty.

## Consequences

- One migration, `20261207100000_tenant_onboarding.sql`, to run on hosted
  databases before the demo script.
- pgTAP fixtures that build their own crop lists switch the trigger off
  inside their test transaction.
- The satellite worker still scans every field with a boundary; a switched-off
  organization's readings are stored but not shown.
