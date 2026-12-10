# Cotizador Drywall · precio por m² en Colombia

Microapp (PWA, funciona sin internet) para cotizar **mano de obra de drywall** por m² y metro lineal:
muros, cielo raso, elementos especiales, masillado y pintura, con precios de referencia por ciudad.

**Enlace:** https://onemoreint.github.io/apps/cotizador-drywall/

## Qué hace

- **Partidas:** muros (1 cara, 2 caras, RH, doble placa, fachada, con diseño), cielo raso (plano, RH, con diseño),
  elementos por metro lineal (cenefa, desnivel, nicho, curvas) y pintura (vinilo, estuco, graniplast).
- **Medidas:** cantidad directa o largo × alto (o ancho) menos vanos.
- **Ciudad y nivel:** 10 ciudades + tabla general; nivel Económico / Promedio / Alto con ajuste fino.
- **Masillado:** % sobre el montaje (la guía usa 20 % a 35 %; por defecto 25 %).
- **Pintura:** por m² de superficie; un muro de 2 caras puede pintarse en 1 o 2 caras.
- **Su propio precio:** cada partida acepta precio manual; acepta `28.500`, `$28.500` o `28500`.
- **Factores:** complejidad, altura (> 2,60 m), urgencia y acceso, sobre el subtotal.
- **Otros cargos:** materiales, transporte, andamios (valor fijo).
- **Tiempo estimado** de montaje con el rendimiento de una cuadrilla (1 oficial + 1 ayudante).
- **Cotización para el cliente:** numerada (COT-0001…), con incluye / no incluye, forma de pago, validez y firmas.
  Se envía por **WhatsApp**, se copia como texto o se guarda en **PDF** (botón PDF / Imprimir).
- **Guardadas:** abrir, duplicar y eliminar. **Mi negocio:** datos del encabezado y valores por defecto.
- Todo se guarda **solo en el dispositivo** (localStorage). No hay servidor ni datos de clientes en el repositorio.

## Precios: de dónde salen

Valores de la guía «Tabla de cobro por m² en Colombia — Drywall» (que cita OneEstimate, julio 2026).
Son **referencias comerciales sin verificar**: el usuario debe revisarlos y usar su propio precio cuando difiera.

Ajustes hechos al pasar la guía a la app:

- **Ciudad:** la guía solo trae la tabla por ciudad del muro 2 caras y dice «aplica la misma proporción» al resto.
  El motor calcula un factor por ciudad en tres puntos (mínimo, promedio, máximo) y lo aplica a todas las partidas.
  Con eso, el muro 2 caras reproduce exacto la tabla de cada ciudad.
- **Ejemplo de la página 8:** la guía usa $22.000/m² en ciudad intermedia, que es el **máximo** de su propia tabla
  (el promedio es $17.000). En la app eso corresponde al nivel «Alto». La prueba lo reproduce: $750.000.
- **Factores:** no se incluyen «ubicación» (ya la da la ciudad) ni «tipo de acabado» (ya son partidas), para no cobrar doble.
- **Muro con diseño:** la guía no da rendimiento numérico («bajo»), así que no suma al tiempo estimado.

## Estructura

```
cotizador-drywall/
├── index.html              Pantalla (3 secciones: Cotizar, Guardadas, Mi negocio)
├── css/app.css             Estilos, móvil primero; vista de impresión para el PDF
├── js/precios.js           SOLO DATOS: catálogo, ciudades, factores, procedencia
├── js/motor.js             SOLO CÁLCULO: sin pantalla ni almacenamiento (reutilizable)
├── js/app.js               Pantalla, guardado en el dispositivo, WhatsApp, PDF
├── manifest.webmanifest    PWA instalable
├── service-worker.js       Funciona sin internet (cambiar VERSION al publicar)
├── icons/
└── tests/
    ├── motor.test.mjs      Pruebas del motor (node --test)
    └── e2e.py              Prueba en navegador real (Playwright)
```

## Cómo probar

```bash
cd cotizador-drywall
npm test                        # pruebas del motor
python3 -m http.server 8765     # abrir http://localhost:8765
python3 tests/e2e.py            # (con el servidor andando) prueba completa en navegador
```

## Uso como módulo de OBRAIA

`js/motor.js` y `js/precios.js` son módulos ES puros (sin DOM, sin dependencias), pensados para ser el
**motor determinístico** de precios de drywall en OBRAIA: la IA propone partidas, el motor calcula, el
profesional valida.

```js
import { cotizar } from './motor.js';

const r = cotizar({
  ciudadId: 'medellin',          // ver CIUDADES en precios.js
  nivel: 0.5,                    // 0 mínimo · 0,5 promedio · 1 máximo
  masilladoPct: 0.25,
  partidas: [
    { id: 'p1', itemId: 'muro-2-caras', cantidad: 20, masillado: true, pinturaId: 'pintura-vinilo', pinturaCaras: 2 },
    { id: 'p2', itemId: 'cielo-plano', cantidad: 12, precioManual: 30000 },   // precio del profesional
  ],
  factores: { altura: 0.10 },
  otros: [{ concepto: 'Transporte', valor: 40000 }],
});
// r.lineas[], r.subtotal, r.ajustes[], r.total, r.tiempo, r.advertencias[]
```

- Cada línea trae `origenPrecio: 'tabla' | 'manual'`, y `precios.js` exporta `FUENTE` con
  `procedencia: 'commercial', verificado: false`: encaja con la trazabilidad de OBRAIA
  (commercial → professional_verified cuando el profesional fija su precio).
- Para OBRAIA (Next.js + TypeScript) basta copiar los dos archivos o importarlos; si se quiere tipado,
  se agrega un `motor.d.ts` sin tocar la lógica.
- En OBRAIA, el catálogo pasará a la base de datos (Supabase); `cotizar(cot, { catalogo, ciudades, factores })`
  ya acepta datos externos en el segundo parámetro.

## Siguientes pasos posibles

1. «Mis precios»: editar la tabla de referencia desde la app (hoy se usa el precio manual por partida).
2. Logo del negocio en la cotización y versión «con su marca» para vender.
3. Cálculo de materiales (placas, perfiles, tornillos, masilla) por partida.

---
Desarrollado por **José Lugo** · +57 312 638 7467 · jose.lugocdv@gmail.com
