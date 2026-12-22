# Acompaña

Seguimiento de personas nuevas para iglesias. HTML, CSS y JavaScript sin dependencias. PWA.

- `index.html`, `js/app.js`: la app. `js/base.js`: textos y valores de fábrica. `js/nube.js`: conexión con Supabase.
- `bienvenida/`: formulario público del QR y afiche para imprimir. `privacidad/`: borrador de la política de datos.
- `supabase/esquema.sql`: tablas, permisos (RLS) y funciones. `supabase/functions/equipo`: crea cuentas con enlaces de un solo uso.

Con `config.js` vacío funciona como demostración. Para ver la demostración con la nube activa: `?demo`.

## Activar la nube
1. Ejecutar `supabase/esquema.sql` en un proyecto de Supabase nuevo.
2. Desplegar la función `equipo` con `verify_jwt = false` (el código de un solo uso es la autorización).
3. `select priv.crear_iglesia('rey-jesus-medellin', 'Rey Jesús Medellín', 'Nombre del administrador');` devuelve el código. El enlace es `…/acompana/#entrar=CODIGO`.
4. Poner la URL y la clave pública en `config.js` y subir la versión de `CACHE` en `sw.js`.

Nunca se suben al repositorio la clave `service_role`, los códigos ni datos de personas.
