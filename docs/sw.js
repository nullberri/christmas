// The HTML includes the music, envelope and scene. Both launch URLs use it.
const scope = self.registration.scope;
const prefix = 'christmas-card-' + scope + '-';
const version = prefix + '4b827dc0a1af532a';
const files = ["./","favicon.ico","apple-touch-icon.png","gift-192.png","gift-512.png","manifest.webmanifest","demo.webmanifest"];
const assets = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll([...assets].map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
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
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const key = url.href === new URL('index.html', scope).href ? scope : url.href;
  if (!assets.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    if (key !== scope) return (await cache.match(key)) || fetch(request);
    // Prefer the current card online. The address bar still controls Demo
    // when a launch falls back to our offline copy.
    try {
      const response = await fetch(request);
      if (response.ok) return response;
      return (await cache.match(key)) || response;
    } catch (error) {
      return (await cache.match(key)) || Response.error();
    }
  })());
});
