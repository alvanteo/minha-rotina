// Deixa o app abrir sem internet. Sempre tenta a versão nova primeiro; sem rede, usa a cópia guardada.
// Só guarda arquivos do próprio app. Nada do Google passa por aqui.
const PREFIX = 'rotina-app-';
const CACHE = PREFIX + 'v1';
const ASSETS = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith(new URL('teste/', self.registration.scope).pathname)) return; // o link de teste tem o próprio
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./', copy)); }
        return res;
      }).catch(() => caches.match('./'))
    );
    return;
  }
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && ASSETS.some(a => new URL(a, self.registration.scope).href === url.href)) {
        const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
