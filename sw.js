// Service worker : cache d'abord pour le code, réseau d'abord pour assets/sheets/.
const VERSION = 'hf-v1';
const FILES = [
  // FILES:BEGIN (mis à jour par node tools/sw-list.js)
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/core/events.js',
  './src/core/input.js',
  './src/core/loop.js',
  './src/core/rng.js',
  './src/core/save.js',
  './src/core/util.js',
  './src/game/grid.js',
  './src/game/pathfinding.js',
  './src/main.js',
  './src/render/renderer.js',
  './src/ui/app.js',
  './src/ui/style.css',
  // FILES:END
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/sheets/')) {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request).then((r) => r || new Response('', { status: 404 }))));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
