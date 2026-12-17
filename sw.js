// Minimal service worker: precache the shell, network first with cache fallback.
// Own cache name so it never collides with the real Tides app on the same origin.
const CACHE = 'test-tides-v6';
const ASSETS = [
  './',
  'index.html',
  'speech.html',
  'share.html',
  'storage.html',
  'wave.html',
  'assets/app.css',
  'assets/wave.css',
  'assets/wave.js',
  'assets/common.js',
  'assets/speech.js',
  'assets/share.js',
  'assets/storage.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('test-tides-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
