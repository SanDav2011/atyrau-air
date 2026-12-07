// Service worker: әрқашан алдымен желі (ескі сан жаңа болып көрінбеуі керек); желі жоқ болса ғана — соңғы сақталған көшірме.
const CACHE = 'aua-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('aua-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  const own = url.href.startsWith(self.registration.scope);
  // карта плиткалары мен санауышқа тимейміз
  if (req.method !== 'GET' || !(own || url.hostname === 'cdnjs.cloudflare.com')) return;
  const key = own ? url.origin + url.pathname : url.href; // ?t=... алып тасталады — кэш өспейді
  e.respondWith(fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}));
    }
    return res;
  }).catch(async err => {
    const hit = await caches.match(key);
    if (hit) {
      if (/\.(csv|json)$/.test(url.pathname)) {
        const client = await self.clients.get(e.clientId);
        if (client) client.postMessage('cached-data');
      }
      return hit;
    }
    throw err;
  }));
});
