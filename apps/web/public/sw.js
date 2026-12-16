// The installed app's service worker (ADR 0041). Deliberately small:
// - The app's built files (hashed scripts, styles, fonts) and its icons are
//   cached, so the app opens faster on a weak network.
// - Pages are never cached: they hold farmer and booking data, which must
//   not be left on a shared phone and must never be shown stale. They always
//   come from the network; only when it fails does the offline page show.
// - No offline saving or syncing (out of scope for the MVP).

const VERSION = "v1";
const STATIC_CACHE = `agri-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("agri-") && key !== STATIC_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Built files never change once published (their names carry a hash), so
// the cached copy is always right.
function isBuiltFile(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pwa/");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  if (isBuiltFile(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then(
          (cached) =>
            cached ||
            fetch(request).then((response) => {
              if (response.ok) {
                cache.put(request, response.clone());
              }
              return response;
            })
        )
      )
    );
  }
  // Everything else (page data, Server Actions, the API, map tiles) goes
  // straight to the network, untouched.
});
