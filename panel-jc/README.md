# Panel JC Soluciones

Panel interno para llevar clientes, proyectos y cobros en pesos. HTML, CSS y JavaScript puro, sin dependencias. Funciona sin internet.

- **Los datos viven solo en el navegador** donde se usa. No se sincronizan entre equipos: use *Ajustes → Descargar copia*.
- **Nunca suba una copia de seguridad a este repositorio:** contiene datos de clientes.
- `?demo=1` abre el panel con negocios inventados, sin tocar los datos reales.

`js/motor.js` tiene las reglas, `js/app.js` la pantalla y `js/calle.js` los dibujos. Cada cliente es un local de la calle: encendido si está al día, a media luz si debe y apagado si tiene un cobro vencido. Pruebas: `npm test`. Para verlo: `npm start`.
Al publicar cambios, suba `VERSION` en `service-worker.js`.

José Lugo · +57 312 638 7467 · jose.lugocdv@gmail.com
