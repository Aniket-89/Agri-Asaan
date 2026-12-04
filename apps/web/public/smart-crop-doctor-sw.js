const CACHE_NAME = "smart-crop-doctor-shell-v1";
const OFFLINE_URL = "/content/smart-crop-doctor/offline.html";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/smart-crop-doctor.webmanifest",
  "/smart-crop-doctor-icon-192.png",
  "/smart-crop-doctor-icon-512.png",
  "/smart-crop-doctor-icon-maskable-512.png",
  "/smart-crop-doctor-logo.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter(
              (cacheName) =>
                cacheName.startsWith("smart-crop-doctor-shell-") && cacheName !== CACHE_NAME
            )
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (
    request.mode === "navigate" &&
    (url.pathname === "/en/farmer" || url.pathname.startsWith("/en/farmer/"))
  ) {
    event.respondWith(
      fetch(request).catch(async () => {
        const offlinePage = await caches.match(OFFLINE_URL);
        return offlinePage ?? Response.error();
      })
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      })
    );
  }
});
