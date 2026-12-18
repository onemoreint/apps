# Área 51 Fast Food · Menú digital

Menú digital animado con pedidos por WhatsApp para **Área 51 Fast Food** («El pana de las hamburguesas»), Santa Rita, Maracay. Es una copia de [MesaQR](../mesaqr/) con la marca del negocio y un tema espacial.

| | |
|---|---|
| **Menú (enlace para clientes)** | https://onemoreint.github.io/apps/area51/app/ |
| **WhatsApp de pedidos** | +58 412-0407203 |
| **Instagram** | [@area51burguers](https://www.instagram.com/area51burguers/) |

## Qué tiene

Todo lo del menú de MesaQR: inicio con buscador, favoritos de la casa, categorías, menú con pestañas, detalle con observaciones, sugerencias al agregar, «¿No sabes qué pedir?», carrito guardado en el teléfono, precios en USD y Bs. (tasa BCV del día) y envío del pedido armado al WhatsApp del negocio.

Lo nuevo de Área 51:

- Cielo estrellado de fondo con estrellas fugaces y nebulosa en movimiento.
- Portada con un platillo volador que abduce, uno tras otro, los platos de la casa; anillo giratorio con el nombre; título con efecto *glitch*; cinta lima que corre con las categorías.
- **Zeta**, el alien del logo, como guía del menú (flota, parpadea y enciende el rayo al sugerir combos).
- **Don Beto · IA**, el mesero de Delicias Eliana: aura de colores, escaneo y "Analizando el menú…" antes de hablar; responde palabra por palabra como un asistente; recomienda platos según el pedido y la hora (con foto, precio y botón Agregar); ofrece bebida al agregar; globo con física de resortes (D3 Motion) y se inclina hacia el dedo. Todo funciona en el teléfono, sin servicios externos.
- Al agregar un producto, un platillo cruza la pantalla: «¡Abducido al pedido!».
- Tarjetas con brillo neón, botones que laten y aparición al bajar.
- Respeta «reducir movimiento» del teléfono.

## Datos del menú

Están en `public/demo-data/menu.json` (nombre, WhatsApp, dirección, formas de pago, productos y precios). Las fotos de productos están en `public/productos/` (recortadas del menú que publica el negocio) y el logo en `public/brand/`.

Funciona en **modo demostración**: los pedidos se envían por WhatsApp pero no se guardan en una base de datos. El panel del dueño se activa si más adelante se conecta Supabase, igual que en MesaQR.

## Publicar cambios

```bash
npm ci
npm test
npm run build:pages   # genera app/ para https://onemoreint.github.io/apps/area51/app/
```

---

Diseñado por **José Lugo** · +57 312 638 7467 · clerigman@gmail.com
