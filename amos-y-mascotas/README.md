# Amos y mascotas
App del cliente (`index.html`), panel del equipo (`panel.html`) y demo sin conexión (`demo.html`). HTML, CSS y JS sin frameworks.

## Conectar
1. Ejecutar `sql/esquema.sql` en un proyecto Supabase vacío.
2. Agregar al equipo: `insert into public.equipo values('correo@en-minusculas.com','admin');`
3. Cargar servicios y productos desde la pestaña Precios del panel.
4. Poner la URL y la clave **publicable** en `config.js`. Nunca la `service_role`.
5. En Supabase > Authentication > URL Configuration, agregar la dirección de `panel.html`. Mantener activa la confirmación de correo.

Después de cambiar algo en `js/` o `estilos.css`: `python3 herramientas/armar-demo.py`.

Sin `config.js` configurado, las páginas abren la demo.

Desarrollado por José Lugo · +57 312 638 7467 · jose.lugocdv@gmail.com
