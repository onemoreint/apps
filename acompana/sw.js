// Primero la red; la copia guardada solo se usa sin conexión.
var PRE = 'acompana-', CACHE = PRE + 'v3';
var ARCH = ['./', 'app.css', 'config.js', 'js/base.js', 'js/nube.js', 'js/app.js', 'manifest.webmanifest', 'img/icon-192.png', 'fonts/onest-latin-400-normal.woff2', 'fonts/onest-latin-600-normal.woff2', 'fonts/onest-latin-800-normal.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARCH); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  // Solo borra versiones viejas de esta app: las demás microapps comparten dominio.
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(PRE) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r.ok) { var copia = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copia); }); }
    return r;
  }).catch(function () {
    return caches.open(CACHE).then(function (c) { return c.match(e.request).then(function (m) { return m || (e.request.mode === 'navigate' ? c.match('./') : Response.error()); }); });
  }));
});
