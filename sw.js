/* Lets the website open as an app, also with slow or no internet. The newest version is always tried first. */
const CACHE = 'nomitra-v1';
const FILES = ['/', '/privacy.html', '/terms.html', '/refund.html', '/shipping.html', '/manifest.json', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(FILES.map((f) => c.add(new Request(f, { cache: 'reload' }))))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Payments, WhatsApp and other websites always use the internet directly
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const key = url.pathname === '/index.html' ? '/' : url.pathname;
  const fresh = fetch(e.request).then(async (res) => {
    if (res.ok && !res.redirected) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return fresh;
    const slow = new Promise((ok) => setTimeout(() => ok(saved), 5000));
    return Promise.race([fresh.catch(() => saved), slow]);
  })());
});
