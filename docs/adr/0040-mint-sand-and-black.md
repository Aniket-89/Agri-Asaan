# 0040. Mint, sand and black: white cards on a gradient

- Status: Accepted (owner direction, 2026-12-14)
- Date: 2026-12-14
- Replaces: the colours, surfaces and shadows of ADR 0039. Its layouts stay
  until each is reviewed in turn. ADR 0017's white-label token rules apply.

## Context

The owner disliked the olive and cream look. Its cards, raised but in a
different colour from the page, read as ordinary drop shadows rather than
neumorphism. From reference designs and mockups with three palettes, the owner
chose white, black, mint and sand with a bright green highlight, and asked for
the redesign to go one piece at a time. This note grows with
each piece; so far: colours and cards, the menu,
Home, the field pages, then bookings.

## Decision

- **Page:** near-white `#F5F7F4` with a soft gradient, mint from the lower
  left and sand `#F4E7D0` from the top right, on one fixed layer.
- **Cards:** white, rounded, with no outline and one soft shadow below. No
  bumps. Menus and controls over a map or photo cast a stronger shadow.
- **Black `#15191B`** for the menu, main actions and whatever is selected.
- **Bright green `#48D17C`** (the brand accent) as a highlight fill, always
  with black text. Readable deep green `#1F7A46` (the brand colour) for links
  and icons. Another organisation's two colours drive the same roles; its
  accent is lightened when too dark for black text.
- **Status and readings keep traffic colours** outside the brand. The
  highlight is not used to say a field is healthy.
- **Menu:** on desktop a slim floating black bar, an icon over one word per
  section, with the language button, sign-out and avatar at its foot. There is
  no top bar. Phones keep a top bar (brand, language, avatar) and get a
  floating bottom bar. Icons always carry a word, for people new to apps. The
  avatar opens the profile page, which holds the full language switch.
- **Density:** from 1024px wide the root font size is 13px instead of 16px, so
  spacing, buttons and icons (all in rem) are about a fifth smaller. Text and
  column widths are in px and do not shrink. Phones and tablets keep 44px
  touch targets; a page marked `data-full-scale` opts out.
- **Home:** a large, light greeting and numbers. Staff see today's spraying
  first, then their queue with one-tap filters, the week's booked acres by
  day, and crop health as a half circle. The half circle counts fields, not
  area, because only a mean reading is stored for every field. A healthy field
  that fell sharply counts as "needs a look", so it always agrees with the
  list under it. Buttons are pill-shaped everywhere.
- **Field cards** (Home, Fields, a farmer's page): a still satellite photo centred on the boundary
  fills the card, with the newest vigour reading drawn inside the boundary and
  the details on dark frosted glass. It is plain SVG over the same map tiles as the
  field page (`lib/maps/still-map.ts`), so no map library loads on Home.
- **Field page:** the map runs edge to edge with the key numbers on the same
  frosted glass. Readings are picked by question first (growth, nitrogen,
  water, burning, photo), then by index, instead of one list of ten. Beside it
  a half circle shows the share of the field's area in each health band; the
  readings each band covers are marked on the chart, not repeated in the list.
  Current weather is four small cards; hours and days stay in one wide card.
- **Bookings:** staff get a day planner, not a list: key numbers, search and
  menus, the week as seven buttons, the chosen day's bookings under their time
  slots, and what waits for the viewer beside it. A search or a status shows
  matching bookings of every day instead. It opens on the first day from today
  with work. Each card shows the field on a still satellite picture, crop,
  pilot and drone (region managers only), note, payment and phone. "New
  booking" picks a farmer, then shows the same form farmers use. A booking puts
  what to do beside its fields, and first on phones, where the step timeline
  (ADR 0031) drops its words. Exact coordinates are no longer printed on the
  booking and farmer pages.
- **Farmer page (staff):** map and field cards on the left, bookings and details
  beside them. Booking moved off this page: its button opens "New booking" with
  the farmer already chosen, so the same form isn't kept in two staff places.
- **Farmers list (staff):** cards with the same still field picture, the crops
  and the farmer's earliest open booking, under the search bar Bookings uses.
- **Register a farmer (staff):** the farmer, their address and the consent are
  three cards, and the hints speak to staff instead of to the farmer.
- **Pilots & drones:** drones and pilots are cards with their next job and how
  many are booked; a drone's status is a menu that saves when changed. Adding a
  drone or inviting a pilot opens its form from a button at the top. A drone's
  or pilot's page shows three key numbers, then upcoming and recent jobs side
  by side.
- **Areas** (was "Territory", now named as in the menu): each region puts its
  villages and their mitras on the left and its regional admins, rate and
  covered places on the right. Adding a district or tehsil is folded away, and
  adding a region or inviting someone opens from a button at the top.
- **Slots**: a bar of the working day shows where each slot sits, so gaps and
  overlaps are plain, and each slot is a card with its times, length and an
  on/off button. Adding a slot opens from a button at the top.
- **A second accent, sand** (`sand`, `sand-soft`, `sand-ink`), chosen by the
  owner on 2026-12-15 so the pages are not all mint. Mint stays for progress
  and "on" (done acres, active slots, the first Home tile); sand marks people
  and places (avatars, person chips, village and farmer tiles, slot icons) and
  the first Bookings tile. Sand is never a status colour.
- **Field page readings** (owner, 2026-12-15): the page does not say
  "satellite" or give the pixel size. Each past reading is a card with the
  ground photo and the field's colours on it. The trend chart has plain axes
  with no coloured bands; each dot takes its health colour.
- The `olive-*` token names stay, as the brand scale whatever its hue;
  renaming them would touch most screens for no visible change.

## Alternatives

- **True neumorphism** (cards the same colour as the page): shown and not
  chosen; card edges are hard to see on cheap phones in sunlight.
- **Sage and lime**, **lake and butter yellow:** shown and not chosen.

## Consequences

- AgriAsaan's stored brand colours must change to `#1F7A46` and `#48D17C` on
  each environment, or the old olive still shows in links and the gradient.
