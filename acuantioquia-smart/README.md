# Acuantioquia Smart · Demo

**Propuesta independiente de José Lugo · Demo con datos ficticios.**

Demostración interactiva de un portal móvil, un asistente de chat simulado (AQUA) y una bandeja de asesores
que comparten el mismo caso. Es un concepto preparado por iniciativa propia: no es el sitio oficial de
Antioqueña de Aguas y Aseo S.A.S. E.S.P., no tiene aval ni convenio con la empresa y no se conecta a sus sistemas.

**Enlace:** https://onemoreint.github.io/apps/acuantioquia-smart/

## Qué incluye

- **Portal:** cuatro accesos (consultar factura, simular pago, reportar un daño, consultar solicitud), avisos por
  sector ficticio, servicios para residentes y para proyectos urbanísticos, y formulario de contacto con opciones de ejemplo.
- **AQUA:** conversación simulada con reglas locales y una máquina de estados, sin IA ni conexión. Acepta botones y texto
  libre, permite volver, cancelar o pedir un asesor, y muestra primero el aviso de emergencia si se menciona peligro.
- **Panel de asesor:** prioridad, filtros, tomar, reasignar, responder, notas internas, resolver con resumen y reabrir.
  Indicadores simulados calculados desde los casos, incluida la mediana hasta la primera respuesta humana.
- **Propuesta:** dos hojas A4 imprimibles con «Guardar como PDF».
- **IA simulada y visible:** la barra «Pregúntale a AQUA» del portal muestra en vivo la intención, el sector y el riesgo
  que detecta; el chat marca qué entendió en cada mensaje; el **copiloto del asesor** resume el caso, sugiere prioridad,
  avisa de casos parecidos en el sector y propone una respuesta. Todo funciona con reglas locales y está rotulado como simulado.
- **Efectos:** río animado y montañas en capas que siguen al puntero, entrada del titular, aparición al desplazar,
  brillo en tarjetas, ondas al pulsar, contadores animados y barra de progreso. Ningún efecto retrasa una acción
  y todos se desactivan si el sistema pide movimiento reducido.

Garantías de la demo: no envía mensajes, correos ni pagos; no recopila datos personales; la política de seguridad
del archivo bloquea conexiones a terceros; el estado se guarda solo en el navegador (`localStorage`, clave
`acuantioquia-smart-demo`). Funciona sin conexión: abriendo el archivo con doble clic o, publicada, como PWA.

## Usarla

- **En línea:** abre el enlace. En el celular puedes instalarla con «Agregar a pantalla de inicio».
- **En un Mac sin internet:** descarga `index.html` y ábrelo con Chrome o Safari.
- **Antes de presentar:** pestaña **Panel** → **Restablecer demo**.

## Estructura

```
acuantioquia-smart/
├── index.html            # demo completa en un solo archivo (generada; no editar a mano)
├── src/
│   ├── shell.html        # estructura y textos fijos
│   ├── styles.css        # estilos
│   └── app.js            # datos ficticios, reglas, AQUA, panel y propuesta
├── build.py              # une src/ en index.html
├── manifest.webmanifest, icon.svg, service-worker.js   # PWA sin conexión
└── tests/run_tests.py    # pruebas de extremo a extremo (Playwright)
```

## Desarrollo

```
python3 build.py            # después de editar algo en src/
python3 tests/run_tests.py  # requiere: pip install playwright && python -m playwright install chromium; pdfinfo (poppler)
```

Las pruebas cubren 360, 768 y 1440 px sin desplazamiento horizontal, el recorrido de la fuga sin duplicados,
respuesta pública frente a nota interna, resolver y reabrir con indicadores, pago simulado sin doble cobro,
código inexistente, propuesta A4 de dos hojas, ausencia de conexiones externas y funcionamiento sin conexión.
El flujo `.github/workflows/acuantioquia-smart-ci.yml` las ejecuta en cada cambio.

## Ruta a producción (a acordar con la empresa)

WhatsApp Business Platform oficial y titularidad del número; costos y volumen; integración autorizada de facturación;
verificación de identidad; acceso por roles; tratamiento y retención de datos (Ley 1581 de 2012); auditoría;
protocolos de urgencias, horarios, responsables y escalamiento humano. Si se usa IA, sobre una base de respuestas
aprobadas, con revisión de contenido y derivación a una persona ante dudas. Nada de esto está habilitado en la demo.
