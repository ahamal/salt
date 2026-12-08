// Keeps the game's files so that it opens, and practice plays, with no connection.
// The page itself is fetched fresh when there is a connection (so a new version arrives at
// once) and from the copy kept here when there is not. Everything else the page asks for
// from this site (the script, whose name changes with its contents, and the maps) is kept
// the first time it is fetched. Calls to the match servers are never kept.
const KEEP = 'carjack-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== KEEP) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/') || url.pathname.startsWith('/sig/')) return;
  const page = e.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.json') || url.pathname.endsWith('.map');
  e.respondWith((async () => {
    const cache = await caches.open(KEEP);
    // (a page is kept under its bare address, whatever was after the question mark)
    const key = e.request.mode === 'navigate' ? '/' : e.request;
    if (page) {
      // the page, the list of maps and the maps themselves can change between versions: fresh when possible
      try { const res = await fetch(e.request); if (res.ok) cache.put(key, res.clone()); return res; }
      catch (err) { const hit = await cache.match(key); if (hit) return hit; throw err; }
    }
    const hit = await cache.match(key);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) cache.put(key, res.clone());
    return res;
  })());
});
