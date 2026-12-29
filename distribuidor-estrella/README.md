# Distribuidor de la Estrella (propuesta)

Demo de catálogo digital con pedidos por WhatsApp, adaptada de la idea de MesaQR a una distribuidora. HTML, CSS y JavaScript sin dependencias, instalable y con uso sin internet.

- **Catálogo:** `index.html` · **Panel del administrador (demo):** `index.html#panel`
- **Productos, precios y listas:** `js/datos.js`. Todo es de ejemplo.
- **WhatsApp:** `NEGOCIO.whatsapp` en `js/datos.js`. Mientras sea propuesta, llega a José Lugo.
- **Fotos:** `img/p/<id>.webp` (400 x 400), con autores y licencias en `creditos.html`
- **Carretilla:** `js/carretilla.js`

No hay base de datos ni inicio de sesión: pedidos, precios y agotados se guardan solo en el celular que los usa.

Antes de abrir al público: autorización del negocio, logo original, fotos, marcas, catálogo y precios reales, horario, zona y costo de domicilio, formas de pago, WhatsApp del negocio, base de datos con acceso para el administrador, revisar los avisos legales de licores y quitar `noindex` y la cinta de propuesta.

Al cambiar archivos, subir la versión en `sw.js` y los `?v=` de `index.html` y `creditos.html`. Sin eso, quien ya visitó la página puede verla en blanco.
