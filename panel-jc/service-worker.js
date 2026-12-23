// Service worker: guarda la app en el dispositivo para que funcione sin internet.
// Al publicar una versión nueva, cambie VERSION para que los teléfonos descarguen los cambios.
const VERSION = 'panel-jc-v2.0.1';
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/motor.js',
  './js/calle.js',
  './fonts/bricolage.woff2',
  './fonts/jakarta.woff2',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
];

// 'reload' evita guardar copias viejas que el navegador tenga en su propia caché.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k.startsWith('panel-jc-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Primero la copia guardada; si no está, la red (y se guarda para la próxima vez).
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((guardado) => guardado || fetch(e.request).then((resp) => {
      if (resp.ok) {
        const copia = resp.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copia));
      }
      return resp;
    }).catch(() => caches.match('./index.html'))),
  );
});
