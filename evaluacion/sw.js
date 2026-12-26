// Evaluación de bienestar (solo salud) — funciona sin conexión después de la primera visita.
const CACHE = "evaluacion-bienestar-v2";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./img/umuvo-blanco.webp", "./img/jose.jpg", "./img/png.jpg", "./img/melatonin.jpg", "./img/slim.jpg", "./img/b12.jpg", "./img/sornie.jpg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
// Solo borra versiones viejas de esta app: el dominio es compartido con las demás.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("evaluacion-bienestar-") && n !== CACHE).map(n => caches.delete(n)))));
  self.clients.claim();
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // Red primero (para recibir cambios), caché si no hay conexión.
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
});
