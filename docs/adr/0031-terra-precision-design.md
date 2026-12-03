# 0031. Terra Precision design: neutral palette, Inter, neumorphic surfaces, farmer tabs

- Status: Accepted (owner direction, 2026-12-02)
- Date: 2026-12-02
- Replaces: the visual parts of ADR 0017 (palette, typography, shadows). ADR
  0017's rules on white-label tokens and Phosphor icons still apply.

## Context

The owner supplied a design brief ("Terra Precision") and asked to adopt its
colour palette, typography, layout and interface patterns without removing
or reinventing any feature: only how much is shown at once, and where, may
change. Mobile first, with a desktop layout and loading skeletons. Mock-ups
were reviewed and approved before implementation; the owner asked for
neumorphic cards, a taller map on the field page with the current weather
on it, and for the full palette to be visible.

## Decision

- **Palette** (`apps/web/src/app/globals.css`): stone canvas `#F5F5F1`, white
  surfaces `#FFFFFF`, mineral secondary surface `#EAEAE4` (pressed-in areas,
  inputs, selected states), border `#D8DAD1`, sage `#A6AD98`, ink
  `#292E2B` / `#656B64` / `#969A91`. The existing token names are kept
  (`canvas`, `surface`, `field`, `ink`, ...) so every screen picks the new
  values up; `line` and `sage` are new.
- **Brand**: the default `--brand` is deep olive `#414D3E` and `--leaf` the
  primary green `#7B826B`. Both stay overridable per organization
  (white-label); the demo organization's seed colours change to match.
- **Status colours** follow the brief: success `#E6EDE5`/`#426847`, warning
  `#F2EBD9`/`#896927`, critical `#F1E3DF`/`#A95343`, information
  `#E4EAF0`/`#496D88`. Crop-health category colours are added for badges and
  zone bars; the satellite pixel map keeps its own colour scale.
- **Typography**: Inter for Latin text and numbers, Noto Sans Devanagari for
  Hindi, both self-hosted through `next/font`. Body 14px (15px for Hindi),
  page headings 24-28px, card titles 16-18px semibold, tabular numerals for
  figures. Mukta is removed.
- **Surfaces**: soft neumorphism by the owner's choice: white cards raised
  with a paired light and sage shadow; tabs, inputs and active navigation are
  pressed in on the mineral surface. The main action is solid deep olive.
  Controls floating on maps use a plain shadow.
- **Icons**: Phosphor, outline (`regular`) weight; the active navigation item
  uses `bold` plus colour.
- **Navigation**: the farmer gets four tabs: Home, Fields (`/dashboard/my-farm`),
  Bookings (`/dashboard/my-bookings`, the booking form and list moved from
  the old My farm page) and Profile (`/dashboard/profile`: account, language,
  sign out). Other roles keep their role sections and open Profile from the
  avatar. The desktop sidebar is white with the account at the bottom.
- **Loading**: `Skeleton`, `SkeletonCard` and `SkeletonList` compose
  placeholders shaped like each page.
- **Field page**: the index map comes first and is tall (60% of the screen
  on phones), with the current weather as a strip in its top-left corner
  and the map controls along the bottom. On desktop the health summary,
  weather and soil tests sit in a side column. Farmers and staff who book
  for farmers get "Book spraying for this field", pinned above the bottom
  bar on phones. Health zones use the fixed crop-health colours.
- **Bookings**: the booking's progress is a step timeline, vertical with all
  labels on phones and horizontal on wider screens.

- **Staff pages** (2026-12-03): informational icons (facts, list rows,
  avatars) use the outline weight; filled icons stay only on status badges,
  banners and button icons. Filters sit on a pressed-in track:
  `SegmentedTabs` when they fit side by side, `FilterChips` (one scrolling
  row) when they do not. Map pins and the legend use the status colours
  (open: sun, sprayed: leaf ink, no recent booking: sky); the location pin
  and boundary handles use the brand colour. The boundary outline keeps its
  bright lime so it stays visible on satellite imagery. On the booking page
  the main action (confirm, verify) is a solid button and the actions that
  need a reason (send back, reject, cancel) fold under one line each.
- **Auth screens** (2026-12-03, owner's choice): no coloured band. The
  app's header (organization mark and name on the left, language on the
  right) sits over one white card on the stone canvas, on phones and
  desktop alike. Icon tiles are pressed in on the mineral surface.

## Alternatives

- Lucide icons as the brief suggests: rejected by the owner to avoid churn;
  Phosphor's outline weight gives the same look.
- Flat cards with borders, as the brief prefers: the owner chose neumorphic
  cards. Shadows stay soft so contrast and readability are unaffected.

## Consequences

- Every screen changes colour and type at once through the tokens; screens
  are then reworked page by page (field page, bookings, pilot and staff
  pages, auth) in later changes.
- The platform back office (`/platform`, ADR 0001) uses the same look, always
  in AgriAsaan's brand whatever site it is opened on, with tabs for overview,
  organizations and staff, and English and Hindi text.
- Hosted demo organizations keep their stored colours until updated, for
  example:
  `update organization_settings set brand_primary_color = '#414d3e', brand_accent_color = '#7b826b' where brand_name = 'AgriAsaan';`
- Old links to `/dashboard/my-farm#book` no longer reach the booking form;
  the app's own links point to `/dashboard/my-bookings#book`.
