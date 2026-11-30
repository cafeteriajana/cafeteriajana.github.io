# SNAPSHOT · estado actual

Fecha: 2026-11-30 · Fase: **plan ejecutado (fases 1–6)**, pendiente de revisión y push de Adam.

## Archivos
| Archivo | Qué hace |
|---|---|
| `data/carta.js` | Todo el contenido: `config`, `local`, 14 `alergenos`, 5 `secciones` con 19 platos. Único archivo a editar. |
| `js/iconos.js` | `window.ICONOS`: SVG de los 14 alérgenos, iconos UI, sello de precio festoneado, arco de marcador, separador. |
| `js/app.js` | Render: cabecera/barra lateral, ficha de plato, páginas inicio, sección (genérica por `data-page` = id de sección), alérgenos, local, qr. Fundido de fichas con IntersectionObserver. |
| `css/styles.css` | Tokens en `:root`, móvil primero, `@media (min-width:960px)` barra lateral + rejilla, `@media print` y `@page qr` A6. |
| `index.html` … `qr.html` (9) | Plantillas finas: `<head>` con título y descripción, `<body data-page>`, `#app`, `<noscript>` generado, 3 scripts. |
| `img/qr.svg` | Generado por `npm run qr` (ahora con `TU_USUARIO`). |
| `img/README.md` | Lista de fotos esperadas por plato y página. |
| `scripts/cargar-carta.mjs` | Carga `carta.js`/`iconos.js` con `vm` (lo usan los demás scripts). |
| `scripts/check.sh` → `check.mjs` | Validación (datos, enlaces, rutas absolutas, colores fuera de `:root`, `<noscript>` sincronizado, `.nojekyll`). `--fotos` lista fotos que faltan. |
| `scripts/fotos-pendientes.sh` | Lista fotos que faltan. |
| `scripts/sincronizar-noscript.mjs` | `npm run noscript`: reescribe el bloque entre `<!-- noscript:inicio/fin -->`. |
| `scripts/generar-qr.mjs` | `npm run qr`: `config.url` → `img/qr.svg`, colores leídos de `styles.css`. |
| `scripts/capturas.mjs` | `npm run capturas`: servidor propio bajo `/jana-carta/`, Playwright a 390×844, 375×667, 1440×900, comprueba desbordamiento, imágenes rotas, objetivos < 44 px, errores de consola. Salida en `capturas/` (ignorada). |
| `.claude/settings.json` + `.claude/hooks/` | PreToolUse bloquea `git push`; PostToolUse (Edit/Write) y Stop corren `check.sh`. |
| `.claude/skills/verificar-carta/` | Skill de verificación con capturas. |
| `package.json` | Solo herramientas: `qrcode`, `playwright`. |

## Cómo se renderiza una página
1. El HTML carga `data/carta.js` (`window.CARTA`), `js/iconos.js` (`window.ICONOS`) y `js/app.js`.
2. `app.js` lee `body[data-page]`: si coincide con un `id` de sección, pinta esa sección; si no, busca `PAGINAS[data-page]` (`inicio`, `alergenos`, `local`, `qr`).
3. `marco()` monta cabecera (logo, lema, nav con `aria-current`, horario de hoy si existe) + `<main id="contenido">` + pie; centra la pestaña activa y activa el fundido.
4. Las fotos son `<img onerror="JANA.sinFoto(this)">`: prueban `data-fallback` y si no, se sustituyen por el arco de marca.

## Cómo se añade un plato
Añadir un objeto a `CARTA.secciones[i].platos` en `data/carta.js` (`id`, `nombre`, `precio`, `alergenos` obligatorios), subir `img/platos/<id>.jpg` y pasar `sh scripts/check.sh`.

## Datos pendientes
Ver `BACKLOG.md` § Stubs pendientes.
