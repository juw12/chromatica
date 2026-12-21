/* Chromatica offline worker: network first for pages, cache first for everything else. */
const CACHE = 'chromatica-23';
const SHELL = [
  './',
  'index.html',
  'css/style.css',
  'vendor/three.min.js',
  'src/00-core.js',
  'src/01-text.js',
  'src/02-realms.js',
  'src/02b-colours.js',
  'src/03-audio.js',
  'src/04-render.js',
  'src/05-world.js',
  'src/06-fx.js',
  'src/07-spirits.js',
  'src/08-player.js',
  'src/09-ui.js',
  'src/09b-story.js',
  'src/09c-quest.js',
  'src/09d-bell.js',
  'src/09d-side.js',
  'src/09e-waystars.js',
  'src/09f-atlas.js',
  'src/09g-harbours.js',
  'src/09h-lanterns.js',
  'src/09i-duets.js',
  'src/09j-garden.js',
  'lab/ferry/story.js',
  'lab/ferry/lake.js',
  'lab/ferry/ferry.js',
  'css/atlas.css',
  'css/wake.css',
  'docs/media/prism-hero.jpg',
  'docs/media/prism-pocket.jpg',
  'lab/ferry/ferry.css',
  'src/09k-nightjar-data.js',
  'src/09k-nightjar.js',
  'src/09l-wake.js',
  'src/09m-channel.js',
  'src/10-game.js',
  'src/11-main.js',
  'fonts/Unbounded.woff2',
  'fonts/Figtree.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'manifest.webmanifest',
  'versions.json'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const isPage = req.mode === 'navigate' || req.url.endsWith('.json');
  if (isPage) {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))));
  } else {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
  }
});
