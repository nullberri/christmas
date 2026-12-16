// The HTML includes the music, envelope and scene. Both launch URLs use it.
const scope = self.registration.scope;
const prefix = 'christmas-card-' + scope + '-';
const build = '744f2716ee9f9e86';
const version = prefix + build;
const files = ["./","favicon.ico","apple-touch-icon.png","gift-192.png","gift-512.png","manifest.webmanifest","demo.webmanifest"];
const assets = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    try {
      await cache.addAll([...assets].map(url => new Request(url, {cache: 'reload'})));
      // A deployment may reach the HTML and worker URLs at different times.
      const card = await cache.match(scope);
      if (!(await card.text()).includes(`<meta name="card-build" content="${build}">`)) {
        throw new Error('Card and worker builds differ');
      }
    } catch (error) {
      await caches.delete(version);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('message', event => {
  if (!event.data?.checkCardBuild || event.data.checkCardBuild === build) return;
  // If storage was evicted, a network-loaded page may already be newer
  // than this worker. Only request a reload when we can serve the card.
  event.waitUntil(caches.match(scope, {cacheName: version}).then(card => {
    if (card) event.source.postMessage({cardBuild: build});
  }));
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
    // Serve the exact build that activated, including on an update reload.
    // The page checks the small worker script for new releases.
    return (await cache.match(key)) || fetch(request);
  })());
});
