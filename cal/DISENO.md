# Sistema de diseño · Calculadora One More

Vale para `cal/` y `cal1/`. En `cal1/` el pedido ocupa 10 de 24 columnas y los avisos van dentro de la tarjeta, sin tapar botones.

Base: **Apple HIG**. Los demás sistemas solo aportan donde HIG no da un número. Si dos chocan, gana HIG, salvo que otro pida algo más accesible.
Las variables viven al inicio del `<style>` de `index.html`. No escribas valores sueltos.

| Tema | Regla | De dónde sale |
|---|---|---|
| Espacio | Una sola escala: 4 · 8 · 12 · 16 · 24 · 32 · 40 · 48 px | Valores que Fluent 2, Atlassian y Carbon tienen en común |
| Texto | 7 tamaños en `rem`; cuerpo 17, mínimo 13 | Apple HIG (17 por defecto, 11 mínimo) |
| Controles | 48 px de alto mínimo; acción principal 56 | HIG 44, Fluent 44 web y 48 Android |
| Contraste | 4.5:1 en texto; 3:1 en bordes de campos y foco | HIG / WCAG AA |
| Ventanas | <600 · 600 · 840 · 1200 px | Material 3 |
| Rejilla | 24 columnas desde 840 px | Ant Design |

## Espacio (`--s-*`)
- 4 a 8: dentro de un componente. 12 a 16: entre controles y relleno. 24 a 48: entre secciones.
- Medidas que no son espacio (alto de control, íconos, fotos, bordes) no usan esta escala.
- Las zonas seguras del teléfono (`env(safe-area-inset-*)`) pueden superar el margen.

## Texto (`--t-*`, tamaño/interlínea)
| Rol | px | Uso |
|---|---|---|
| display | 56/64 | Precio en vista Cliente |
| large | 34/40 | Producto elegido, totales |
| title | 28/36 | Título de sección y de hoja, cifras |
| head | 22/28 | Encabezados internos |
| body | 17/24 | Texto, botones, campos |
| sub | 15/20 | Apoyo, etiquetas, filtros |
| foot | 13/20 | Moneda local y notas cortas |

Oswald para títulos y cifras, Poppins para lo demás. Las cifras grandes usan interlínea 1.1: es la única excepción, la exige el rodillo de dígitos.

## Rejilla
| Ventana | Margen | Separación | Productos por fila | Pedido |
|---|---|---|---|---|
| Compacta <600 | 16 | 16 | 2 (1 con letra muy grande) | Barra inferior y hoja |
| Media 600–839 | 24 | 24 | 3 | Barra inferior y hoja |
| Expandida 840–1199 | 24 | 24 | 3 (15 columnas) | Panel fijo (9 columnas) |
| Grande ≥1200 | 32 | 24 | 4 (16 columnas) | Panel fijo (8 columnas) |

Con menos de 480 px de alto (teléfono acostado) se usa la distribución media. El corte de 840 está en el CSS y en el JS (`wide`): cámbialos juntos.

## Color y estados
- **Cian** = acción. **Seleccionado** = inverso del fondo: blanco sobre azul, azul sobre claro.
- El producto elegido lleva borde verde azulado; el cian sobre claro no llega a 3:1.
- Lo seleccionado también se anuncia con `aria-pressed` o `aria-current`.
- Desactivado: gris con texto legible, sin transparencia. Si no se entiende por qué, se explica al lado.
- Rojo solo para riesgo, error o borrar.

## Esquinas y movimiento
- 8 miniaturas · 16 campos y cajas internas · 24 tarjetas · 32 ficha y hojas · píldora para botones.
- Interior = exterior menos relleno (ficha 32 − 16 = 16; tarjeta 24 − 8 = 16).
- Agregar un producto lo hace saltar en arco hasta el carrito visible, que rebota al recibirlo.
- Si el teléfono pide menos movimiento, los efectos empiezan apagados y el carrito solo parpadea. «Activar efectos» lo cambia y se recuerda.
- `prefers-contrast` refuerza bordes y textos.

## Antes de publicar
1. Ningún `px` suelto en `margin`, `padding` o `gap`.
2. Probar en 320, 390, 600, 840 y 1280 px, y con la letra al 200 %.
3. Sin desplazamiento horizontal ni textos fuera de su caja.
4. Precios y mensaje de WhatsApp iguales a la versión anterior.
