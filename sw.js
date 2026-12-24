// Opens the newest page when online, and the saved copy when offline.
// GitHub lets browsers reuse files for 10 minutes, so every page load asks the server again.
const CACHE = 'split-bill-v5';
const FILES = ['./', 'figtree.woff2', 'manifest.webmanifest', 'icon-180.png?v=2', 'icon-192.png?v=2', 'icon-512.png?v=2'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('split-bill-') && k !== CACHE);
  await Promise.all(old.map(k => caches.delete(k)));
  await self.clients.claim();
  // Versions 1 to 4 can't refresh themselves, so refresh them from here once.
  if (old.some(k => /-v[1-4]$/.test(k)))
    for (const c of await self.clients.matchAll({type: 'window'})) c.navigate(c.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r.url, {cache: 'no-cache'}).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); }
      return res;
    }).catch(() => caches.match('./')));
  } else e.respondWith(caches.match(r).then(hit => hit || fetch(r)));
});
