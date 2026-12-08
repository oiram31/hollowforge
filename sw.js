// Service worker : réseau d'abord (toujours la dernière version), cache en secours hors ligne ; prend la main dès l'installation.
const VERSION = 'hf-1.7.4';
const FILES = [
  // FILES:BEGIN (mis à jour par node tools/sw-list.js)
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/core/audio.js',
  './src/core/events.js',
  './src/core/input.js',
  './src/core/loop.js',
  './src/core/rng.js',
  './src/core/save.js',
  './src/core/util.js',
  './src/data/affixes.js',
  './src/data/balance.js',
  './src/data/curses.js',
  './src/data/guilds.js',
  './src/data/heroes.js',
  './src/data/legendaries.js',
  './src/data/monsters.js',
  './src/data/research.js',
  './src/data/rooms.js',
  './src/data/sets.js',
  './src/data/sprites.js',
  './src/data/texts.js',
  './src/data/traps.js',
  './src/data/zones.js',
  './src/game/combat.js',
  './src/game/endless.js',
  './src/game/entities.js',
  './src/game/forge.js',
  './src/game/grid.js',
  './src/game/guilds.js',
  './src/game/heroes.js',
  './src/game/loot.js',
  './src/game/lordspells.js',
  './src/game/monsters.js',
  './src/game/pathfinding.js',
  './src/game/possession.js',
  './src/game/progression.js',
  './src/game/raid.js',
  './src/game/research.js',
  './src/game/rooms.js',
  './src/game/traps.js',
  './src/game/zones.js',
  './src/main.js',
  './src/render/renderer.js',
  './src/render/scene.js',
  './src/render/slicer.js',
  './src/render/sprites.js',
  './src/ui/app.js',
  './src/ui/gestures.js',
  './src/ui/menus.js',
  './src/ui/prep.js',
  './src/ui/raidscreen.js',
  './src/ui/skin.js',
  './src/ui/style.css',
  './src/version.js',
  // FILES:END
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // réseau d'abord (toujours la dernière version en ligne), cache en secours hors ligne
  {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.status === 404 && url.pathname.includes('/assets/sheets/')) return new Response(null, { status: 204 });
      if (!r.ok && !url.pathname.includes('/assets/sheets/')) return caches.match(e.request, { ignoreSearch: true }).then((c) => c || r);
      if (r.ok && !url.search) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || new Response(null, { status: url.pathname.includes('/assets/sheets/') ? 204 : 503 }))));
  }
});
