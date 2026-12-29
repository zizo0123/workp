const shellCache = 'passerelle-shell-v1';
const dataCache = 'passerelle-public-v1';
const imageCache = 'workup-image-v1';
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(['/'])));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => ![shellCache, dataCache, imageCache].includes(key)).map((key) => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.hostname === 'images.unsplash.com' && request.destination === 'image') {
    event.respondWith(caches.open(imageCache).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/api/offres' || url.pathname === '/api/accueil') {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) caches.open(dataCache).then((cache) => cache.put(request, response.clone()));
      return response;
    }).catch(async () => (await caches.match(request)) || new Response(JSON.stringify({ message: 'Hors connexion' }), { status: 503, headers: { 'Content-Type': 'application/json' } })));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/')) || Response.error()));
  }
});
