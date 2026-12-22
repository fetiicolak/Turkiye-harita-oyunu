const CACHE_NAME = 'turkiye-harita-oyunu-v20';
const CORE_ASSETS = [
  './',
  './index.html',
  './gizlilik.html',
  './styles.css?v=20',
  './app.js?v=20',
  './config.js?v=20',
  './vendor/supabase.js?v=20',
  './account.js?v=20',
  './manifest.webmanifest',
  './assets/app-icon-192.png',
  './assets/app-icon-512.png',
  './assets/favicon.png',
  './assets/ataturk-portre.webp',
  './assets/kapak-turkiye-kure.webp',
  './assets/kapak-turkiye-kure-mobil.webp',
  './assets/turkiye_iller.geojson',
  ...Array.from({ length: 81 }, (_, index) => `./assets/sesler/${String(index + 1).padStart(2, '0')}.mp3`)
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    // Yalnızca oyun sayfası index.html olarak saklanır; gizlilik sayfası onun yerine yazılmamalı.
    const pageKey = requestUrl.pathname.endsWith('/gizlilik.html') ? './gizlilik.html' : './index.html';
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(pageKey, copy));
          }
          return response;
        })
        .catch(() => caches.match(pageKey))
    );
    return;
  }

  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request))
  );
});
