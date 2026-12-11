const CACHE = 'scoundrel-v15';
const FILES = [
  './', './index.html', './table.css', './game.js', './replay.js', './replay-ui.js', './sound.js', './progress.js', './analytics.js', './locale.js', './experience.js', './app.js',
  './multiplayer.js', './demo-opponent.js', './online.js', './controller.js', './effects.bundle.js', './pwa.js', './manifest.webmanifest', './favicon.svg',
  './assets/01_Crossbow.jpg', './assets/02_Sword.jpg', './assets/03_Axe.jpg', './assets/04_Mace.jpg',
  './assets/05_Goblin.jpg', './assets/06_Skeleton.jpg', './assets/07_Orc.jpg', './assets/08_Demon.jpg',
  './assets/09_Poison_Potion.jpg', './assets/icon-192.png', './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('scoundrel-') && key !== CACHE).map((key) => caches.delete(key)))));
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
    }
    return response;
  }).catch(async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === 'navigate') return caches.match('./index.html');
    return Response.error();
  }));
});