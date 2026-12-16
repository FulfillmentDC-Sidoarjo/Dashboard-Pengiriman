
const PREFIX = 'rc-lite-shell:' + self.registration.scope;
const CACHE = PREFIX + ':v4.0';
const INDEX = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.add(INDEX))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k =>
          k.startsWith(PREFIX + ':') && k !== CACHE
        ).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const r = event.request;

  if (
    r.mode !== 'navigate' ||
    r.method !== 'GET' ||
    !r.url.startsWith(self.registration.scope)
  ) return;

  const url = new URL(r.url);
  const base = new URL(self.registration.scope);

  if (
    url.pathname !== base.pathname &&
    url.pathname !== new URL(INDEX).pathname
  ) return;

  const cache = caches.open(CACHE);

  const network = fetch(r).then(async res => {
    if (res.ok) {
      await (await cache)
        .put(INDEX, res.clone())
        .catch(() => {});
    }
    return res;
  });

  event.waitUntil(network.catch(() => {}));

  event.respondWith(
    cache.then(async c =>
      (await c.match(INDEX)) ||
      await network.catch(() =>
        new Response(
          'Belum ada salinan offline. Buka website dengan koneksi internet terlebih dahulu.',
          {
            headers: {
              'Content-Type': 'text/plain; charset=utf-8'
            }
          }
        )
      )
    )
  );
});
