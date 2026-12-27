# Supermercado Su Hacienda

Copia de `mi-tienda-residencial` con otra marca y un catálogo de 8.005 productos.

- **Tienda:** `index.html` · **Mostrador con pistola lectora:** `tienda.html`
- **Datos de la tienda** (WhatsApp, horario, domicilio, pagos): `js/config.tienda.js`
- **Catálogo:** `js/productos.js`, generado desde el Excel. Se omitieron 288 registros: 203 sin nombre real, 84 con precio 0 y 1 con precio $1.
- **Imágenes genéricas por categoría:** `img/categorias/`

Todavía no tiene base de datos ni panel administrativo. Los pedidos llegan por WhatsApp,
las existencias son un valor inicial de prueba (99) y el estado del pedido solo se ve en el teléfono que lo hizo.

Pendiente antes de abrir al público: WhatsApp del supermercado, horario, costo y mínimo de domicilio,
torres o direcciones de entrega, y datos de Nequi, Daviplata o banco. Al terminar, quitar `noindex` de `index.html`.

Al cambiar archivos, subir la versión en `sw.js` y los `?v=` de los HTML.
