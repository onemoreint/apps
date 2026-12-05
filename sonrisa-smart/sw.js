// Modo sin internet: guarda la app en el equipo. Al cambiar archivos, sube VERSION.
const VERSION = 'sonrisa-smart-v1';
const ARCHIVOS = [
  './', 'index.html', 'app.html', 'manifest.webmanifest', 'css/app.css',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/db.js', 'js/util.js', 'js/comun.js', 'js/estado.js', 'js/licencia.js', 'js/odontograma.js', 'js/impresion.js', 'js/semilla.js',
  'js/vistas/inicio.js', 'js/vistas/agenda.js', 'js/vistas/pacientes.js', 'js/vistas/paciente.js', 'js/vistas/ajustes.js', 'js/vistas/activar.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primero la red (para recibir mejoras); si no hay internet, la copia guardada.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('app.html')))
  );
});
