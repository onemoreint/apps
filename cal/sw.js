// Calculadora One More: siempre busca la versión nueva y, sin internet, abre la guardada
const CACHE = 'cal-onemore-v1';
const FILES = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Solo borra versiones viejas de esta app: el dominio es compartido con las demás
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('cal-onemore-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // las tasas van directo a su fuente
  const page = e.request.mode === 'navigate';
  e.respondWith(
    fetch(e.request)
      .then(r => { if (r.ok && !page) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } else if (r.ok && /\/cal\/(index\.html)?$/.test(url.pathname)) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); } return r; })
      .catch(() => caches.match(page ? './index.html' : e.request).then(r => r || Response.error()))
  );
});
