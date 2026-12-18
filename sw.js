const CACHE_NAME = "mi-agenda-cache-v10";
const ASSETS = [
  "/Agenda-Celular/",
  "/Agenda-Celular/index.html",
  "/Agenda-Celular/styles.css",
  "/Agenda-Celular/app.js",
  "/Agenda-Celular/manifest.json",
  "/Agenda-Celular/icon.svg",
  "/Agenda-Celular/1000929474.jpeg",
  "/Agenda-Celular/1000252536.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
      );
    })
  );
});