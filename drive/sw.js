// U-MUVO Hub: siempre busca la versión nueva y, sin internet, abre la guardada
const CACHE = 'hub-umuvo-v1';
const FILES = ['./index.html', './manifest.webmanifest', 'app-192.png', 'icono.png', 'logo.png', 'umuvo-blanco.webp', 'umuvo-negro.png', 'jose.jpg', 'png.jpg', 'melatonin.jpg', 'b12.jpg', 'slim.jpg', 'omevia.jpg', 'ladies.jpg', 'gentleman.jpg', 'dekamin.jpg', 'sornie.jpg', 'mascarilla.jpg']
  .map(f => f.startsWith('./') ? f : './img/' + f);
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Solo borra versiones viejas de esta app: el dominio es compartido con las demás
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('hub-umuvo-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function guardar(req, r) {
  const copia = r.clone();
  caches.open(CACHE).then(c => c.put(req, copia));
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (FONTS.test(req.url)) { // la letra no cambia: primero la guardada
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => guardar(req, r))));
    return;
  }
  if (new URL(req.url).origin !== location.origin) return; // videos y Drive van directo
  const llave = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(
    fetch(req)
      .then(r => r.ok ? guardar(llave, r) : r)
      .catch(() => caches.match(llave).then(m => m || Response.error()))
  );
});
