// MycoMDF • APPRENDRE-01 • Copie de secours pour GitHub Pages.
const scope = self.registration.scope;
const prefix = 'mycomdf-saintes-' + scope + '-';
const version = prefix + '62b8a520da03c6af';
const assets = new Set([
  'index.html', 'carte.html', 'territoire.js', 'sources.html', 'app.webmanifest',
  'icon192.png', 'icon512.png', 'AGPL-3.0.txt', 'Leaflet.txt', 'OFL.txt'
].map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await Promise.all([...assets].map(async url => {
      const response = await fetch(url, {cache:'reload', redirect:'error'});
      if (!response.ok || response.type !== 'basic' || response.url !== url)
        throw new Error('Ressource indisponible');
      await cache.put(url, response);
    }));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  url.hash = '';
  url.search = '';
  const key = url.href === scope ? scope + 'index.html' : url.href;
  if (!assets.has(key)) return;
  // Le cache ne participe pas aux ouvertures réussies en ligne.
  event.respondWith((async () => {
    let response;
    try {
      response = await fetch(request);
      if (response.status < 500) return response;
    } catch { /* Hors ligne ou panne de transport. */ }
    try {
      const backup = await caches.match(key, {cacheName:version});
      if (backup && backup.ok && backup.type === 'basic' && !backup.redirected)
        return backup;
    } catch { /* Le navigateur peut refuser le stockage. */ }
    return response || new Response('Connexion indisponible. Réessayez en ligne.', {
      status:503, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}
    });
  })());
});
