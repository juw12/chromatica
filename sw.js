/* One coherent build at a time. Never reclaim another project’s cache on a shared origin. */
const CACHE = 'chromatica-26';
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
  'src/09e-keepsakes.js',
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
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'manifest.webmanifest',
  'versions.json'
];
const files = new Set(SHELL.map((path) => new URL(path, self.registration.scope).href));
self.addEventListener('install', (event) => {
  // Let an existing client finish on its own worker. addAll commits atomically.
  const requests = Array.from(files, (url) => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    for (const name of names) {
      if (name !== CACHE && /^chromatica-\d+$/.test(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Preserve query parameters in the address bar, not in the cache key.
  url.search = '';
  if (!files.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
