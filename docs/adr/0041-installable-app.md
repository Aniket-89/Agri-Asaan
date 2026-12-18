# 0041. The installable app: manifest, icons and a small service worker

- Status: Accepted (owner approval, 2026-12-15)
- Date: 2026-12-15

## Context

AGENTS.md asks for an installable PWA, mobile-first, for low-end Android
phones on weak networks, while ruling out offline drafts, offline writes and
synchronization for the MVP. The app is white-label (ADR 0017): an
organization's phones must show its own name and mark, never AgriAsaan's.

Pages are rendered on the server with the signed-in person's data (farmers,
fields, bookings, readings). Phones are often shared within a family or a
village.

## Decision

- **Manifest** at `/manifest.webmanifest`, built per request from the
  hostname's public branding: name, short name, description in the
  remembered language, standalone display, start URL `/dashboard` (which
  sends a signed-out person to sign in). Background and theme colour are the
  page colour `#F5F7F4`.
- **Icons** at `/pwa/icon-192.png`, `/pwa/icon-512.png`, `/pwa/maskable-512.png`
  and `/pwa/apple-touch.png`, drawn per request with `next/og`: the tenant's
  uploaded logo, else the AgriAsaan leaf for the platform's own brand, else
  the organization's initial on its colour. The logo is fetched from our own
  storage address (built by `brandLogoUrl`, never from the request), checked
  for type and size, and falls back if it cannot be loaded.
- **Browser-tab icon** (added 2026-12-18): `/pwa/favicon-32.png`, drawn the
  same way but filling its square on a clear background; `/favicon.ico` is
  rewritten to it. It replaces the default Next.js `favicon.ico`, which
  showed the framework's logo for every brand.
- **The manifest link and Apple tags are fixed tags in the root layout's
  head.** Request-time metadata streams into the body, where browsers ignore
  a manifest; the tags need no request data because the manifest and icons
  pick the brand themselves.
- **Service worker** `/sw.js`, registered in production builds only:
  - caches only built files (`/_next/static/`, hashed and immutable) and the
    icons, cache-first;
  - **never caches pages, page data, Server Actions or API responses.** Page
    navigations always go to the network; only when the network fails is the
    static, bilingual `/offline.html` shown;
  - is served with `no-cache` so updates are picked up on the next visit, and
    clears older `agri-` caches when a new version activates.
- **Launch splash** (added 2026-12-16): the brand's `/pwa/` icon on the page
  colour with a soft pulse and a moving line, shown once each time the app or
  tab is opened and skipped on reloads in the same session (a head script
  checks `sessionStorage` before the first paint). It is part of the static
  shell, so it paints at once, fades out when the app is interactive (shown
  for at least 0.7 s), and CSS hides it after 8 s whatever happens. Calm
  under reduced motion. Moving between pages never shows it.
- The proxy leaves `pwa/`, `sw.js`, `offline.html` and `manifest.webmanifest`
  without a locale prefix.

## Alternatives

- **Caching pages for offline reading** (network-first with a cached
  fallback): rejected. It would leave personal farmer data on shared phones
  and show stale bookings as if current; true offline use needs the deferred
  offline design (local data store, sync, conflict handling).
- **A PWA library** (Serwist, next-pwa): rejected for now. The worker is
  about sixty lines; a library would add build configuration and a
  dependency for features the MVP does not use.
- **Static icon files**: rejected, they would show AgriAsaan's mark on every
  white-label install.

## Consequences

- Phones can add the app to the home screen; it opens full screen on the
  dashboard in the organization's name.
- Repeat visits load scripts and styles from the phone, which helps on weak
  networks. Every page still needs the network.
- Raising `VERSION` in `sw.js` is only needed when the worker's own rules
  change; built files carry their own hashes.
- Offline reading or writing, when scoped, needs a new ADR.
