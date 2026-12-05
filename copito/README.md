# Copito ❄︎

Nieve y Navidad sobre el escritorio del Mac. Es una app de barra de menú hecha en Swift, sin dependencias externas, para Apple silicon y macOS 14 o más nuevo. Además trae su landing y la página web del tren de regalo.

- Landing: https://onemoreint.github.io/apps/copito/
- Tren de regalo (funciona en cualquier navegador): https://onemoreint.github.io/apps/copito/regalo/

## Qué hace

| Función | Gratis | Plus |
|---|---|---|
| Nieve que se acumula sobre las ventanas y el piso, con carámbanos; se cae al mover la ventana | ✓ | ✓ |
| 6 climas: nieve, hojas, lluvia con rayos, sakura, luciérnagas, estrellas fugaces | ✓ | ✓ |
| Fechas latinas: Velitas (7 dic) y Pólvora (31 dic), automáticas con «clima del día» | | ✓ |
| Muñecos con gorro navideño, copa, lana o sombrero vueltiao | 1 | 8 |
| Árbol con luces, guirnalda y estrella | | ✓ |
| Luces navideñas colgando de las ventanas | | ✓ |
| Fondos de pantalla de invierno únicos (se dibujan en el Mac), uno nuevo cada día | | ✓ |
| Guerra de bolas (⌥ + clic), sacudir ventanas, quitanieves | ✓ | ✓ |
| Tren de regalo por enlace (WhatsApp); se ve en la app o en el navegador | ✓ | ✓ |
| Atajo ⌃⌥S, se pausa con pantalla completa y con la pantalla apagada, ahorra con batería | ✓ | ✓ |

No pide permisos sensibles: solo lee la posición y el tamaño de las ventanas, nunca su contenido.

## Estructura

```
copito/
  index.html            landing (HTML/CSS/JS vanilla)
  regalo/index.html     ver y crear trenes de regalo en el navegador
  version.json          versión publicada (la app la consulta una vez al día)
  descargas/Copito.dmg  lo publica GitHub Actions al fusionar en main
  mac/
    Package.swift
    Sources/Copito/     código de la app
    Resources/Info.plist
    scripts/build-app.sh   compila Copito.app y Copito.dmg
    scripts/make-icon.swift
    tools/generar-licencia.swift
```

## Compilar en tu Mac

Necesitas Xcode o, como mínimo, las herramientas de línea de comandos (`xcode-select --install`).

```bash
cd copito/mac
./scripts/build-app.sh          # deja build/Copito.app y build/Copito.dmg
open build/Copito.app
```

En GitHub, el flujo `.github/workflows/copito-mac.yml` hace lo mismo en un Mac en cada cambio de `copito/mac/`. Abre la app, la deja nevar 45 s y manda un tren de prueba. Si la app se cierra, el flujo falla. Al fusionar en `main` copia el `.dmg` a `copito/descargas/`.

## Licencias Plus (sin servidor)

Las claves `COPITO-…` van firmadas con Ed25519 y la app las verifica sin internet.

1. **Una sola vez**, desde `copito/mac`: `swift tools/generar-licencia.swift nueva-clave`
   - Guarda la clave privada en `~/.copito/clave-privada.txt`, **fuera del repo**. Haz una copia segura: si la pierdes, no puedes emitir más claves.
   - Escribe la clave pública en `Sources/Copito/Config.swift`. Haz commit de ese cambio.
2. **Por cada venta:** `swift tools/generar-licencia.swift emitir cliente@correo.com 1` (usa `3` para el plan de 3 Macs). Le mandas al cliente la clave que imprime.

Límite honesto: sin servidor, el tope de 1 o 3 Macs depende de la confianza. Si hace falta controlarlo, el siguiente paso es un registro de activaciones (por ejemplo en Supabase).

## Pendientes para vender en serio

- **Firma y notarización de Apple** (cuenta Apple Developer, US$99 al año). Así desaparece el aviso «Abrir igualmente». El script ya acepta `SIGN_IDENTITY="Developer ID Application: …"`.
- **Pago automático:** hoy la compra va por WhatsApp. Se puede cambiar por un enlace de pago de Bold en `Config.buyURL` y en los botones de la landing.
- **Revisar la marca «Copito»** (registro, dominio y redes) antes de invertir en publicidad.
