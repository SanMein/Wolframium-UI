/* Офлайн-режим: все статические ресурсы кэшируются при первом открытии страницы.
   Список ресурсов проверяет scripts/check-project.mjs. */
const CACHE_NAME = 'wolframium-ui-0.4.1-r1';

const ASSETS = [
  './',
  './index.html',
  './components.html',
  './404.html',
  './about.html',
  './sources.html',
  './privacy.html',
  './accessibility.html',
  './terms.html',
  './manifest.webmanifest',
  './theme-wolframium-dark.webmanifest',
  './theme-wolframium-light.webmanifest',
  './theme-uranium-dark.webmanifest',
  './theme-uranium-light.webmanifest',
  './theme-aurum-dark.webmanifest',
  './theme-aurum-light.webmanifest',
  './theme-argentum-dark.webmanifest',
  './theme-argentum-light.webmanifest',
  './theme-cuprum-dark.webmanifest',
  './theme-cuprum-light.webmanifest',
  './theme-titanium-dark.webmanifest',
  './theme-titanium-light.webmanifest',
  './theme-graphite-dark.webmanifest',
  './theme-graphite-light.webmanifest',
  './assets/css/theme.css',
  './dist/wolframium-ui.css',
  './assets/css/style.css',
  './assets/css/components.css',
  './assets/js/theme.js',
  './assets/js/app.js',
  './assets/js/components.js',
  './assets/data/families.json',
  './components/contract.json',
  './docs/COMPONENT-API.md',
  './docs/INTEGRATION.md',
  './docs/ARCHITECTURE.md',
  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/img/shots/lineup-wolframium-dark.webp',
  './assets/img/shots/lineup-wolframium-light.webp',
  './assets/img/shots/lineup-uranium-dark.webp',
  './assets/img/shots/lineup-uranium-light.webp',
  './assets/img/shots/lineup-aurum-dark.webp',
  './assets/img/shots/lineup-aurum-light.webp',
  './assets/img/shots/lineup-argentum-dark.webp',
  './assets/img/shots/lineup-argentum-light.webp',
  './assets/img/shots/lineup-cuprum-dark.webp',
  './assets/img/shots/lineup-cuprum-light.webp',
  './assets/img/shots/companion-table-dark.webp',
  './assets/img/shots/companion-table-light.webp',
  './assets/img/shots/companion-card-dark.webp',
  './assets/img/shots/companion-card-light.webp',
  './assets/img/shots/companion-tools-dark.webp',
  './assets/img/shots/companion-tools-light.webp',
  './assets/img/shots/companion-lab-dark.webp',
  './assets/img/shots/companion-lab-light.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).catch(() => {
        if (request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
