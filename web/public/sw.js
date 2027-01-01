/* Opens the site without a connection: the last page shell and its files. Data never goes in here. */
const CACHE = 'kham-2';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.add('/')).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then((r) => { if (r.ok && url.pathname === '/') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put('/', copy))); } return r; }).catch(() => caches.match('/')));
    return;
  }
  // Names of built files change with their content, so a kept copy is never old.
  if (url.pathname.startsWith('/assets/')) e.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(request, copy))); } return r; })));
});
