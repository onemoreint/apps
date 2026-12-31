# MASTER — TUBBEES
## Ficha
Landing de venta por WhatsApp de perfumes TUBBEES (Eau de Parfum, 50 ml), al público y a emprendedores en Colombia. Acción única: pedir por WhatsApp.
## Colores
Fucsia #E91E63, rosa intenso #D81B60 (botones), rosa claro #FFF0F6 (fondo), dorado #D4AF37 (insignias), ciruela #43102A (texto). Cada aroma usa el color de mancha de su empaque.
## Letras
Baloo 2 (titulares), Poppins (texto).
## Formas e iconos
La mancha irregular de las etiquetas TUBBEES; radios de 28 px; iconos SVG.
## Composición
Carrusel giratorio con los trece perfumes; catálogo y packs junto a una caja de regalo que resume el pedido.
## Elemento memorable
La caja de regalo que se llena con los frascos elegidos.
## Diales
Variedad 8, movimiento 8, densidad 4.
## Lo que aquí no se hace
No prometer envío gratis, contraentrega, duración en horas, originalidad certificada ni ganancias. No mostrar costos ni márgenes.
## Cómo editar
En `index.html`, objeto `CONFIG`: WhatsApp, `precioUnidad`, `abonoPorcentaje`, `kitsActivos` (true muestra “Quiero venderlos”), precio especial de cada pack, aromas y `video`. Si cambia el precio o el abono, actualizar también título, descripciones y `portada.jpg`.
## Cambios
- 2026-12-31: primera publicación. Precio $67.500 por unidad.
- 2026-12-31: catálogo de 8 a 13 aromas (nuevos: Dreamy Treats, Lychee Lush, Cookies & Cream, Cherry Luxe, Chocolate Fudge) y fotos nuevas en todos.
- 2026-12-31: venta por encargo con anticipo de $25.000 por perfume; precio $49.900, Dúo $94.900, Trío $139.900; kits de emprendedor ocultos.
- 2026-12-31: el abono pasa a ser el 50% del total; el otro 50% se paga al recibir.
- 2026-12-31: pago del abono dentro del pedido, con QR Bre-B de Nequi y Bancolombia (CONFIG.pagos y PAGOS_QR). Si cambia una llave, hay que cambiar también su QR.
- 2026-12-31: cuenta de ahorros Bancolombia con botón de copiar en el pago (CONFIG.pagos, campo ahorros).
- 2026-12-31: precio corregido a $67.500 por perfume; Dúo $135.000 y Trío $202.500 (unidades x precio).
- 2026-12-31: video propio de 15 s (tubbees.mp4) en Míralos de cerca. Lleva escrito el precio, el WhatsApp y el 50%: si cambian, hay que rehacerlo.
- 2026-12-31: el video sube debajo del inicio; arranca solo en silencio al verse y se pausa al salir.
