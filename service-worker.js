const CACHE_NAME = "wolframium-ui-v0.3.1.1";
const ASSETS = [
  "./",
  "./index.html",
  "./404.html",
  "./manifest.webmanifest",
  "./assets/css/theme.css",
  "./assets/css/style.css",
  "./assets/js/theme.js",
  "./assets/js/app.js",
  "./assets/data/families.json",
  "./assets/icons/favicon.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
