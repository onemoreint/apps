# SONRISA SMART CO

Software para consultorios odontológicos (PWA offline, HTML/CSS/JS sin frameworks). Producto de JC Soluciones Tecnológicas.

- **Landing de venta:** `index.html` — planes, odontograma de muestra y «Pedir demo» de 7, 12 o 21 días por WhatsApp.
- **App:** `app.html` — agenda, pacientes, odontograma, evoluciones, presupuestos (PDF y WhatsApp), pagos y saldos, recetas, consentimientos y copia de seguridad.
- **Generador de licencias (solo el dueño):** `../sonrisa-smart-licencias/`.

## Licencias

Una licencia es un texto firmado con ECDSA P-256 (`SS1.<datos>.<firma>`). La app solo lleva la clave **pública**, así que verifica sin internet y nadie puede fabricar licencias sin la clave privada.

| Tipo | Duración |
| --- | --- |
| Demo 7 / 12 / 21 días | Cuenta desde la fecha de emisión; el día de emisión es el día 1 |
| Mensual / Trimestral / Anual | 1, 3 o 12 meses |
| Vitalicia | No vence |

| Plan | Profesionales | Consultorios |
| --- | --- | --- |
| Personal | 1 | 2 |
| Clínica | 3 | 5 |
| Pro | 10 | 15 |

Planes y tipos se definen en `js/licencia.js` (los usan la app y el generador). Los precios de la landing están en la tabla `PRECIOS` de `index.html`.

Reglas:
- Sin licencia o vencida → **solo lectura**: se ve todo y se descarga la copia, pero no se crea ni se edita nada. Los datos nunca se borran.
- Al renovar se sigue donde se quedó.
- Una demo no reemplaza una licencia pagada que sigue activa.
- Si se atrasa el reloj del equipo, la app usa la fecha más alta que ya vio.

**La clave privada (`CLAVE-PRIVADA-SonrisaSmart-NO-COMPARTIR.json`) nunca se sube al repositorio.** Si se pierde no se pueden emitir más licencias; si se filtra, cualquiera podría fabricarlas (habría que cambiar el par de claves y reemitir).

## Datos

Todo se guarda en el navegador del equipo (IndexedDB). No hay servidor. La copia de seguridad (Ajustes → Copia de seguridad) es un JSON que sirve para respaldar o pasar a otro equipo.

## Probar

```
npm test                 # licencias, odontograma e importación CSV
npx serve ..             # y abrir http://localhost:3000/sonrisa-smart/
```

Al cambiar archivos de la app, sube `VERSION` en `sw.js` para que los equipos instalados reciban la actualización.

## Pendiente (siguientes fases)

Imágenes y radiografías, periodontograma, portal del paciente, sincronización en la nube entre varios equipos (Supabase), recordatorios automáticos (API de WhatsApp Business) y facturación electrónica DIAN.
