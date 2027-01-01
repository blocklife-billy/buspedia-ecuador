/**
 * Buspedia Ecuador — Progressive Web App Service Worker
 * - Static shell assets: Stale-While-Revalidate
 * - HTML & GET /api/*: Network-First with graceful offline cache fallback
 */
const CACHE_NAME = "buspedia-ec-v1";
const STATIC_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/style.css",
  "/detail.css",
  "/feedback.css",
  "/ecuador-plate.css",
  "/ecuador-plate.js",
  "/feedback.js",
  "/pwa.js",
  "/logo_buspediaec.png",
  "/planificador",
  "/explorar",
  "/comparar",
  "/simulador",
  "/fotos"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(STATIC_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStatic = /\.(css|js|png|jpg|jpeg|webp|svg|webmanifest|ico)$/i.test(url.pathname);

  if (isStatic) {
    // Stale-while-revalidate for fast static assets
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, clone));
            }
            return res;
          })
          .catch(() => cached);
        return cached || net;
      })
    );
    return;
  }

  // Network-first for HTML pages and GET /api/*
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && (req.mode === "navigate" || url.pathname.startsWith("/api/"))) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") return caches.match("/");
          return new Response(
            JSON.stringify({ success: false, error: "Sin conexión a internet (modo sin conexión)." }),
            { status: 503, headers: { "Content-Type": "application/json; charset=UTF-8" } }
          );
        })
      )
  );
});
