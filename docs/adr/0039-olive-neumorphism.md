# 0039. Olive neumorphism on cream

- Status: Colours, surfaces and shadows replaced by ADR 0040; the rest accepted
  (owner direction, 2026-12-12)
- Date: 2026-12-12
- Replaces: the palette, surface and shadow parts of ADR 0031. ADR 0031's
  Inter typeface, Phosphor outline icons and farmer tabs still apply, as do
  ADR 0017's white-label token rules.

## Context

The owner found the app's text had no hierarchy, controls were oversized,
the sidebar and language switch looked unpolished, and reading colours did
not read as status. After reviewing mockups, the owner chose to keep
neumorphism, in olive with cream and warm charcoal, and to apply a 60/30/10
colour split.

## Decision

- **Three levels in colour as well as shadow:** a cream page (`#EBE7DC`),
  warm white raised cards (`#FAF8F2`) and pressed-in areas a shade darker
  than the page (`#E5E1D5`). Light comes from the top left: an off-white
  highlight and an olive-tinted shade.
- **Neumorphism only where it reads well:** cards are raised, inputs are
  pressed in. Buttons, tabs, the language switch, badges and icon tiles
  are flat olive tints. Floating controls over maps use a drop shadow.
- **An olive scale, 50 to 950,** generated from the organisation's
  `--brand` in its own hue: fixed lightness steps, soft chroma on the pale
  steps, a chroma floor on the dark ones so a greyish brand still reads as
  a colour. Another organisation's colour gets the same ladder
  (white-label).
- **60/30/10.** Cream for most of the screen; olive 950 for the sidebar,
  with a lighter 800 fill and a pale marker for the current page; olive
  600 for main actions, a clear step livelier than the sidebar.
- **AgriAsaan's brand colour** moves from the grey-green `#414D3E` to a
  true olive `#4F5B31` (accent `#8A9358`), which sits with the warm cream.
- **Status and readings use traffic colours** outside the brand: green,
  yellow, orange, red, plus brass for confirmed or scheduled.
- **Type scale:** page titles 26 to 28 px bold, card and section titles
  15 px semibold, body 14 px, labels 12 to 13 px. Secondary text stays at
  4.5:1 contrast or more on the cream.
- **Shell:** a compact dark sidebar with the profile and a sign-out icon at
  the bottom, a slim top bar on desktop holding a small EN / हि switch, and
  a back link styled as a small breadcrumb above detail pages.
- Corner sizes come from two tokens: cards 18 px, controls 12 px.

## Alternatives

- **Flat cards with hairline borders:** mocked up and declined; the owner
  prefers neumorphism.
- **Cards in the same cream as the page** (classic neumorphism): built
  first and declined; the owner wants cards to stand apart in colour.
- **Neumorphic bumps on every control:** built and declined; buttons and
  the sidebar blurred into one colour.

## Consequences

- Neumorphism lowers contrast between surfaces, so hierarchy has to come
  from type and from depth used sparingly. Every new component follows the
  raised, pressed-in, flat rule above.
- The field page puts the choice of reading on the map itself (a grouped
  list, folded on phones) with the pass date and weather, beside one reading
  card; history, weather, sowing and soil tests follow below.
- Home answers "what needs me now" instead of repeating the menu. Admins get
  the bookings waiting on them and the fields whose latest pass is worth a
  look; mitras follow open bookings, pilots their next jobs, farmers their
  fields and open bookings.
