/* DudhSetu service worker
   Network-first for the app shell so installed apps always get the newest code,
   with a cache fallback so milk receipt keeps working with no internet.
   (Same strategy as the Dudh Dairy app.) Bump CACHE on every release. */
const CACHE = 'dudhsetu-v10-20261128';

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  // The page sends the files it already loaded (hashed JS/CSS) so the first visit works offline too.
  if (e.data && e.data.type === 'CACHE_URLS') e.waitUntil(caches.open(CACHE).then((c) => Promise.all(e.data.urls.map((u) => c.add(u).catch(() => {})))));
});

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icons/icon-192.png'])).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;
  if (sameOrigin && url.pathname.endsWith('/sw.js')) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req);
      if (fresh && (fresh.status === 200 || fresh.type === 'opaque')) cache.put(req, fresh.clone()).catch(() => {});
      return fresh;
    } catch (err) {
      const hit = await cache.match(req, { ignoreVary: true, ignoreSearch: req.mode === 'navigate' });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const shell = (await cache.match('./', { ignoreVary: true })) || (await cache.match('./index.html', { ignoreVary: true }));
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
