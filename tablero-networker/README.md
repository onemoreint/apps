# Tablero del Networker · José Lugo

Regalo para captar prospectos: el networker arma en 2 minutos su tablero del mes y se lo envía a José por WhatsApp.

- **Enlace:** https://onemoreint.github.io/apps/tablero-networker/
- HTML/CSS/JS sin dependencias. PWA: funciona sin conexión después de la primera visita.
- No hay servidor: los números se guardan solo en el teléfono de la persona (localStorage) y salen únicamente si toca «Envíame mi tablero».

## Recorrido (una pantalla por bloque)
1. Nombre, país (define la moneda) y empresa (opcional).
2. Meta del mes y de 3 meses (si no la pone, se calcula como 3 × la del mes).
3. Cobrado, costo de producto y gastos: publicidad, apps, eventos y transporte, otros.
4. Presentaciones, clientes nuevos y socios nuevos.
5. Contenido: vistas, guardados y mensajes, este mes y el pasado.
6. Su gente: en seguimiento, clientes de cada mes, socios activos.

Lo que deja vacío aparece como «pendiente», nunca como cero.

## El tablero
- Tablero general: cobrado, ganancia real y barra de la meta con la rayita de «dónde deberías ir hoy».
- Semáforo según el día del mes: verde al día o con ventaja, amarillo poner atención (hasta 15 % por debajo del ritmo), rojo con atraso.
- Bloques de avance (mes y 3 meses), presentación a cierre, finanzas, contenido y gente, cada uno con «Qué significa».
- «Las 3 cosas para mirar esta semana», sacadas de sus números con reglas fijas (función `tresCosas`).

## Captura
- **Envíame mi tablero por WhatsApp:** mensaje con su resumen, sus 3 cosas y una etiqueta: 🔥 Necesita ayuda ya · 🌱 Interesado.
- **Quiero que se llene solo:** oferta del CRM, etiqueta 🔥 Quiere el CRM.

## Cómo cambiar datos
Todo en el objeto `CONFIG` al inicio del `<script>` de `index.html` (asesor, WhatsApp y texto de la oferta). Países y monedas en `PAISES`; preguntas en `PASOS`.

## Fases
- [x] Fase 1: recorrido, tablero, 3 cosas y captura por WhatsApp.
- [ ] Fase 2: botón para compartir el tablero como imagen y analítica de visitas.
- [ ] Fase 3: versión con el WhatsApp de cada socio (duplicación).
