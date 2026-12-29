const V = "distribuidor-estrella-v1";
const A = ["./", "index.html", "css/estilos.css", "js/datos.js", "js/dibujos.js", "js/app.js", "fonts/sofia-sans.woff2", "fonts/sofia-sans-xc.woff2", "manifest.webmanifest", "img/icono-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(A)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("distribuidor-estrella-") && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
/* Primero la red, para ver siempre lo último; sin conexión, lo guardado. */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(k => k.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
