# SNAPSHOT · estado actual

Fecha: 2026-11-30 · Fase: **plan ejecutado (fases 1–6) + arreglos de la revisión**, pendiente de revisión y push de Adam.

## Archivos
| Archivo | Qué hace |
|---|---|
| `data/carta.js` | Todo el contenido: `config`, `local`, 14 `alergenos`, 5 `secciones` con 19 platos. Único archivo a editar. |
| `js/iconos.js` | `window.ICONOS`: SVG de los 14 alérgenos, iconos UI, sello de precio festoneado, arco de marcador, separador. |
| `js/app.js` | Render: cabecera/barra lateral, ficha de plato, páginas inicio, sección (genérica por `data-page` = id de sección), alérgenos, local, qr. Fundido de fichas con IntersectionObserver. |
| `css/styles.css` | Tokens en `:root`, móvil primero, `@media (min-width:960px)` barra lateral + rejilla, `@media print` y `@page qr` A6. |
| `index.html` … `qr.html` (9) | Plantillas finas: `<head>` con título y descripción, `<body data-page>`, `#app`, `<noscript>` generado, 3 scripts. |
| `img/qr.svg` | Generado por `npm run qr`. **No está en el repo** hasta que Adam dé su usuario de GitHub; sin él (o con `TU_USUARIO` en `config.url`) `qr.html` muestra "QR pendiente" y no ofrece Imprimir. |
| `img/README.md` | Lista de fotos esperadas por plato y página. |
| `scripts/cargar-carta.mjs` | Carga `carta.js`/`iconos.js` con `vm` (lo usan los demás scripts). |
| `scripts/check.sh` → `check.mjs` | Validación (datos, enlaces, rutas absolutas, colores fuera de `:root`, `<noscript>` sincronizado, `.nojekyll`). `--fotos` lista fotos que faltan. |
| `scripts/fotos-pendientes.sh` | Lista fotos que faltan. |
| `scripts/sincronizar-noscript.mjs` | `npm run noscript`: reescribe el bloque entre `<!-- noscript:inicio/fin -->`. |
| `scripts/generar-qr.mjs` | `npm run qr`: `config.url` → `img/qr.svg`, colores leídos de `styles.css`. |
| `scripts/capturas.mjs` | `npm run capturas` (sustituye a `python3 -m http.server` del plan): servidor propio bajo `/jana-carta/` (400 si la URL está mal codificada, no sale de la carpeta), páginas sacadas de `CARTA.secciones` + inicio/alérgenos/local/qr + otros `.html` de la raíz, Playwright a 390×844, 375×667, 1440×900, comprueba desbordamiento, imágenes rotas, objetivos < 44 px, errores de consola. Salida en `capturas/` (ignorada). |
| `.claude/settings.json` + `.claude/hooks/` | `bloquear-push.sh` (PreToolUse, Bash): bloquea `git push` también con `git -C <dir> push` y dentro de `sh -c`/`eval`; no bloquea mensajes de commit que digan "git push"; sin `jq` bloquea todo lo que contenga "push". `check-tras-editar.sh` (PostToolUse Edit/Write) y `check-al-parar.sh` (Stop) corren `check.sh`. |
| `.claude/skills/verificar-carta/` | Skill de verificación con capturas. |
| `package.json` + `package-lock.json` | Solo herramientas: `qrcode`, `playwright` (versiones fijadas en el lock). |

## Cómo se renderiza una página
1. El HTML carga `data/carta.js` (`window.CARTA`), `js/iconos.js` (`window.ICONOS`) y `js/app.js`.
2. `app.js` lee `body[data-page]`: si coincide con un `id` de sección, pinta esa sección; si no, busca `PAGINAS[data-page]` (`inicio`, `alergenos`, `local`, `qr`).
3. `marco()` monta cabecera (logo, lema, nav con `aria-current`, horario de hoy si existe) + `<main id="contenido">` + pie; centra la pestaña activa y activa el fundido.
4. Las fotos son `<img onerror="JANA.sinFoto(this)">`: prueban `data-fallback` y si no, se sustituyen por el arco de marca.

## Modelo de plato
- Obligatorios: `id`, `nombre`, `precio`, `alergenos`. Opcionales: `explica` (panes: qué es, línea en cursiva bajo el nombre), `descripcion`, `incluye`, `bebida`, `pendiente`, `revisar`.
- `bebida` es texto libre (antes `incluyeBebida: true`): la pastilla dice "Incluye " + `bebida`. El Ftor dice "té o café" a propósito, como en su cartel.
- Precios: los de `data/carta.js` son orientativos aprobados por Adam el 30/11; `pendiente: true` hasta confirmarlos con Jana antes de imprimir los QR.

## Cómo se añade un plato
Añadir un objeto a `CARTA.secciones[i].platos` en `data/carta.js` (`id`, `nombre`, `precio`, `alergenos` obligatorios), subir `img/platos/<id>.jpg` y pasar `sh scripts/check.sh`.

## Datos pendientes
Ver `BACKLOG.md` § Stubs pendientes.
