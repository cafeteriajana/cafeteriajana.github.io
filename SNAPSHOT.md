# SNAPSHOT · estado actual

Fecha: 2026-12-10 · Fase: **solo fotos aprobadas** en la rama `opciones` (sin merge ni push hasta el OK de Adam): fotos de `aprobadas/` y `retocadas/` (más yogur y tortitas), el resto sin foto; «Para acompañar» eliminada (yogur a Desayunos); bloque «Refrescos y otras bebidas»; 6 secciones, 62 platos. Antes: fotos con su fondo original en 5:4 al 85 % del arco, precios sin sello. Copas de IMG_9103 recortadas enteras (máscara de la foto entera + `zona`); bebidas al 86 % del alto; Refrescos con opciones. Tostadas chocolate, salmón y atún con foto de la clienta; tomate y huevo sin foto (pendiente); Baghrir fuera de Panes. Brunch Jana alejado (plato + tabla, `caja` a mano). Pendiente: ver `>RESUME HERE` de `BACKLOG.md`.

## Archivos
| Archivo | Qué hace |
|---|---|
| `data/carta.js` | Todo el contenido: `config`, `local`, 14 `alergenos`, 6 `secciones` (desayunos, tostadas, panes, salados, dulces, bebidas) con 63 platos; 15 con `webp: true` + `alt` (los demás, tarjeta de texto o, en Bebidas, línea de la lista de precios); 39 con `alergenosPendientes: true`. Bebidas lleva `bloques` (calientes, naturales, especiales, otras) y cada plato su `bloque`. Un solo Té marroquí (`te-marroqui`, 2,50 €, tetera). Yogur con granola 9,00 € con la foto de la sesión ("bowl-jana"). `local.fotos: []`. |
| `js/iconos.js` | `window.ICONOS`: SVG de los 14 alérgenos, iconos UI (incl. `taza` para la pastilla de bebida), sello de precio festoneado, arco de marcador (ocupa todo el ancho de la foto), separador. |
| `js/app.js` | Render: cabecera/barra lateral, ficha de plato (con foto) y tarjeta de texto (`fichaTexto`, sin foto; van después de las de foto); en secciones con `bloques`, `bloques()` + `linea()` (lista compacta de precios), páginas inicio (portada + índice "Nuestra carta" con nº de platos + accesos), sección (genérica por `data-page` = id de sección; `.rejilla-3` si los platos son múltiplo de 3), alérgenos, local, qr. Fundido de fichas con IntersectionObserver (escalonado con `--retraso`; muestra también las anteriores si se saltan). `resumenLocal()` arma el subtítulo de "El local" con los datos que existan. |
| `css/styles.css` | Tokens en `:root` (colores, sombras, curvas `--ease-out`, `--lateral`, `--ancho-max`, `--radio-ficha`), móvil primero; 600–959 px tableta (2 columnas); ≥ 960 px barra lateral a sangre (fondo pintado en `.marco`), contenido de 1240 px máx., fichas horizontales (1 columna hasta 1279, 2 desde 1280; `.rejilla-3` = 3 verticales); bloque "Movimiento" (fundido, View Transitions, `:active`, hover con ratón); `@media print` y `@page qr` A6. |
| `index.html` … `qr.html` (11, con `salados.html` y `dulces.html`) | `viewport-fit=cover` (safe areas). Plantillas finas: `<head>` con título y descripción, `<body data-page>`, `#app`, `<noscript>` generado, 3 scripts. |
| `fotos.html` | Herramienta interna para la sesión de fotos (no es página de la carta): `noindex`, no enlazada, no se modifica. Ficha por producto (nombre, precio, sección, tipo de servicio, descripción, variantes, alérgenos, notas internas), guía de tomas por ángulo, fotos en IndexedDB del móvil y descarga en ZIP (`producto_angulo_n.jpg` + `productos.json` + `productos.md`) para descomprimir en `fotos-originales/`. Carga Manrope de Google Fonts y JSZip 3.10.1 de cdnjs (con `integrity` SHA-384). |
| `img/qr.svg` | Generado por `npm run qr` para `https://kasrawiiibit.github.io/jana-carta/`. Si falta (o `config.url` lleva `TU_USUARIO`), `qr.html` muestra "QR pendiente" y no ofrece Imprimir. |
| `img/platos/` | Solo `<id>-600.webp` + `<id>-1200.webp` (cuadradas, sin metadatos) de los 18 platos con foto de la sesión. Sin JPG antiguos ni fotos IA. `img/local/` vacía (sin fotos del local aún). |
| `img/README.md` | Fotos esperadas y cómo se generan. |
| `scripts/fotos-seleccion.json` | Por plato (`id`): `origen` (archivo de `fotos-originales/`), `giro`, `enderezar`, `cx`/`cy`/`lado` del recorte cuadrado. |
| `scripts/procesar-fotos.mjs` | `npm run procesar-fotos [-- --solo id,id] [-- --previa <carpeta>] [-- --estilo mezcla|auto --destino <carpeta>]` (con `auto`, parte de `fotos-originales/auto/` y salta los "repetir"): foto y recorte de `fotos-originales/seleccion.json` → `centrado-auto.json` → `fotos-seleccion.json`; EXIF → giro → recorte 1:1 → corrección igual para todas (`COLOR`) → WebP q80 1200/600 (< 200 KB; plan B: calidad menor y mediana 3 px). |
| `scripts/servidor.mjs` | Servidor estático bajo `/jana-carta/` (sin carpetas privadas). Lo usan `capturas.mjs` y `servir.mjs`. Con `estilos`: `/estilos/` → `capturas/estilos/` y `POST /estilos/guardar-seleccion` (valida y escribe solo `fotos-originales/seleccion.json`). |
| `scripts/preparar-revision.py` | `npm run revision-fotos`: todas las candidatas con el estilo de la mezcla, centrado automático y la herramienta de revisión en `capturas/estilos/revision/`. |
| `scripts/birefnet.py` | BiRefNet (MIT) en local con PyTorch/MPS: máscara del producto para D. Modelo fijado a un commit. |
| `scripts/ampliar-mesa.py` | Amplía solo la mesa con IOPaint/LaMa donde el producto no cabe; marca "repetir" si haría falta inventar plato o comida. Salida en `fotos-originales/ampliadas/`. |
| `.venv-iopaint/` | Entorno aparte para IOPaint (Python 3.11, ignorado en git). |
| `scripts/revision/` | Fuentes de la herramienta de revisión (`index.tpl`, `revision.js`, `revision.css`). No es página de la carta. |
| `scripts/fotos-v1.py` | `npm run fotos-v1 [-- --solo id,id]`: fotos de la entrega v1. Mismo tamaño que Ftor (ocupación 0,587), D para platos, blanco con sombra para bebidas (alfa suave de BiRefNet, cristal aclarado), Bizcocho enderezado. Escribe `fotos-originales/auto/` (+ `decisiones.json`). |
| `scripts/fotos-auto.py` | `npm run fotos-auto [-- --solo id,id]`: elige foto, encaja el producto entero centrado (franjas visibles de ficha móvil, ordenador y portada), estilo D/real/A y deja `fotos-originales/auto/<id>.jpg` + `decisiones.json`. |
| `scripts/carta-prueba.mjs` | `npm run carta-prueba [-- --mezcla]`: copia de la carta en `capturas/estilos/carta-prueba/` con las fotos automáticas (o las de la revisión con `--mezcla`) y su `alt`. |
| `scripts/servir.mjs` | `npm run servir [-- --puerto 8080] [-- --estilos]`: sirve en `0.0.0.0` e imprime la URL para el móvil; `--estilos` añade `capturas/estilos/` en `/estilos/`. |
| `scripts/prueba-estilos.py` | Prueba de estilos de foto (Python de `.venv/`: Pillow, numpy, rembg). Toma 4 fotos con el recorte de `fotos-seleccion.json`, genera original + A (limpia) / B (cálida) / C (fondo crema) / D (madera común) y la máscara en `capturas/estilos/img/`, y la página `capturas/estilos/index.html`. Modelo de rembg elegido por foto. |
| `scripts/prueba-mezcla.py` | Prueba de mezcla: platos sólidos con D mejorado (modelo de rembg y retoque de máscara por foto, madera igualada a las originales, sombra de contacto) y bebidas con A cálida, con el mismo tono. Escribe `capturas/estilos/mezcla/` y una copia de la carta en `capturas/estilos/carta/` con esas fotos en WebP. |
| `.venv/` | Entorno de Python 3.12 para rembg (ignorado en git). |
| `scripts/cargar-carta.mjs` | Carga `carta.js`/`iconos.js` con `vm` (lo usan los demás scripts). Exporta `INTERNAS` (`["fotos.html"]`): `.html` de la raíz que no son páginas de la carta. |
| `scripts/check.sh` → `check.mjs` | Validación (datos, enlaces, rutas absolutas, colores fuera de `:root`, `<noscript>` sincronizado, `.nojekyll`; `INTERNAS` con `noindex` y sin enlaces desde la carta). `--fotos` lista fotos que faltan. |
| `scripts/fotos-pendientes.sh` | Lista fotos que faltan. |
| `scripts/sincronizar-noscript.mjs` | `npm run noscript`: reescribe el bloque entre `<!-- noscript:inicio/fin -->`. |
| `scripts/generar-qr.mjs` | `npm run qr`: `config.url` → `img/qr.svg`, colores leídos de `styles.css`. |
| `scripts/capturas.mjs` | `--salida <carpeta>` y `--todas` (añade 768×1024 y 1920×1080); fuerza la carga de fotos `lazy` antes de capturar. `npm run capturas` (sustituye a `python3 -m http.server` del plan): servidor propio bajo `/jana-carta/` (400 si la URL está mal codificada, no sale de la carpeta), páginas sacadas de `CARTA.secciones` + inicio/alérgenos/local/qr + otros `.html` de la raíz, Playwright a 390×844, 375×667, 1440×900, comprueba desbordamiento, imágenes rotas, objetivos < 44 px, errores de consola, WebP que no cargan (404 = error) y peso por página; espera a que todas las fotos estén decodificadas antes de capturar. `--vistas 390x844,1280x800` para tamaños a medida. Salida en `capturas/` (ignorada). |
| `.claude/settings.json` + `.claude/hooks/` | `bloquear-push.sh` (PreToolUse, Bash): bloquea `git push` también con `git -C <dir> push` y dentro de `sh -c`/`eval`; no bloquea mensajes de commit que digan "git push"; sin `jq` bloquea todo lo que contenga "push". `check-tras-editar.sh` (PostToolUse Edit/Write) y `check-al-parar.sh` (Stop) corren `check.sh`. |
| `.claude/skills/verificar-carta/` | Skill de verificación con capturas. **Solo en local** (`.claude/skills/` está en `.gitignore`). |
| `.claude/skills/{design-taste-frontend,impeccable,emil-design-eng,mobile-native}` + `skills-lock.json` | Skills de diseño de terceros (versiones fijadas en el lock). **Solo en local**: no están en git ni se publican; el lock sí está en git. Se siguen sus guías; no se ejecutan sus binarios/scripts. |
| `package.json` + `package-lock.json` | Solo herramientas: `qrcode`, `playwright`, `sharp` (versiones fijadas en el lock). |

## Cómo se renderiza una página
1. El HTML carga `data/carta.js` (`window.CARTA`), `js/iconos.js` (`window.ICONOS`) y `js/app.js`.
2. `app.js` lee `body[data-page]`: si coincide con un `id` de sección, pinta esa sección; si no, busca `PAGINAS[data-page]` (`inicio`, `alergenos`, `local`, `qr`).
3. Al navegar, el CSS pide View Transitions entre documentos (fundido de 140/260 ms; en ordenador la barra lateral, `view-transition-name: lateral`, no se mueve). Solo funciona servido por http(s).
4. `marco()` monta cabecera (logo, lema, nav con `aria-current`, horario de hoy si existe) + `<main id="contenido">` + pie; centra la pestaña activa y activa el fundido.
5. Las fotos de plato salen de `fotoPlato()` (WebP con `srcset` 600/1200 y `sizes` si `webp: true`; si no, el JPG). Todas son `<img onerror="JANA.sinFoto(this)">`: prueban `data-fallback` y si no, se sustituyen por el arco de marca.

## Modelo de plato
- Obligatorios: `id`, `nombre`, `precio`, `alergenos`. Opcionales: `explica` (panes: qué es, línea en cursiva bajo el nombre), `descripcion`, `incluye`, `bebida`, `pendiente`, `revisar`, `alergenosPendientes` (sin alérgenos confirmados: `alergenos: []` y la web dice "Consulta los alérgenos al personal"; en el filtro nunca es apto), `webp` (tiene foto nueva) y `alt` (obligatorio con `webp`; `check.sh` lo exige).
- `bebida` es texto libre (antes `incluyeBebida: true`): la pastilla dice "Incluye " + `bebida`. El Ftor dice "té o café" a propósito, como en su cartel.
- Precios: los que vienen de `fotos-originales/productos.json` (sesión de fotos, 2026-12-09) no llevan `pendiente`; el resto son orientativos aprobados por Adam el 30/11 con `pendiente: true` hasta confirmarlos con Jana antes de imprimir los QR.

## Cómo se añade un plato
Añadir un objeto a `CARTA.secciones[i].platos` en `data/carta.js` (`id`, `nombre`, `precio`, `alergenos` obligatorios), poner su foto en `fotos-originales/`, añadirla a `scripts/fotos-seleccion.json`, `npm run procesar-fotos -- --solo <id>`, poner `webp: true` y `alt` en el plato y pasar `sh scripts/check.sh`.

## Datos pendientes
Ver `BACKLOG.md` § Stubs pendientes.
