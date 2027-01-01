// Service worker: guarda el juego para jugar sin conexión.
// Sirve primero lo que hay en caché y a la vez lo actualiza desde la red, así cada
// publicación nueva se ve en la siguiente visita sin tener que cambiar la versión a mano.
const CACHE = 'ecos-del-alba-v6';
const FILES = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './src/art/sprites.js',
  './src/art/tiles.js',
  './src/data/db.js',
  './src/data/maps.js',
  './src/data/maps2.js',
  './src/data/maps3.js',
  './src/data/music.js',
  './src/data/story.js',
  './src/data/story2.js',
  './src/data/story3.js',
  './src/engine/audio.js',
  './src/engine/font.js',
  './src/engine/gfx.js',
  './src/engine/input.js',
  './src/engine/lighting.js',
  './src/engine/save.js',
  './src/engine/script.js',
  './src/engine/util.js',
  './src/game/battle.js',
  './src/game/field.js',
  './src/game/gear.js',
  './src/game/menu.js',
  './src/game/quests.js',
  './src/game/screens.js',
  './src/game/shop.js',
  './src/game/state.js',
  './src/game/ui.js',
  './src/main.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => (req.mode === 'navigate' ? cache.match('./index.html') : Response.error()));
  }));
});
