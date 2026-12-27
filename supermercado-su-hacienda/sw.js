/* Service worker: permite abrir la tienda sin internet (catálogo guardado).
   Cada vez que cambies archivos: sube VERSION aquí y el ?v= de index.html
   (y de esta lista) para que los teléfonos descarguen la versión nueva. */
const VERSION = "hacienda-v1.0.0";
const ARCHIVOS = [
  "./",
  "index.html",
  "css/estilos.css?v=1.0.0",
  "js/config.tienda.js?v=1.0.0",
  "js/productos.js?v=1.0.0",
  "js/utilidades.js?v=1.0.0",
  "js/qr.js?v=1.0.0",
  "js/codigos.js?v=1.0.0",
  "js/tienda.js?v=1.0.0",
  "css/tienda.css?v=1.0.0",
  "tienda.html",
  "manifest-tienda.webmanifest",
  "js/datos.js?v=1.0.0",
  "js/carrito.js?v=1.0.0",
  "js/app.js?v=1.0.0",
  "js/particulas.js?v=1.0.0",
  "img/logo.svg",
  "img/categorias/despensa.svg",
  "img/categorias/aceites.svg",
  "img/categorias/enlatados.svg",
  "img/categorias/desayuno.svg",
  "img/categorias/lacteos.svg",
  "img/categorias/carnes.svg",
  "img/categorias/fruver.svg",
  "img/categorias/panaderia.svg",
  "img/categorias/bebidas.svg",
  "img/categorias/snacks.svg",
  "img/categorias/dulces.svg",
  "img/categorias/congelados.svg",
  "img/categorias/aseo-hogar.svg",
  "img/categorias/aseo-personal.svg",
  "img/categorias/farmacia.svg",
  "img/categorias/mascotas.svg",
  "img/categorias/hogar.svg",
  "img/categorias/licores.svg",
  "img/categorias/cigarrillos.svg",
  "img/categorias/otros.svg",
  "img/icono-192.png",
  "manifest.webmanifest"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k.startsWith("hacienda-") && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Red primero (para tener siempre lo último) y, si no hay internet, la copia guardada.
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // "no-cache": siempre pregunta al servidor si hay versión nueva (rápido,
  // usa ETag), así los residentes ven los cambios apenas se publican.
  const destino = req.mode === "navigate" ? req.url : req;
  e.respondWith(
    fetch(destino, { cache: "no-cache" })
      .then((res) => {
        const copia = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copia));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match("index.html")))
  );
});
