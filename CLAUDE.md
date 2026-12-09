# Cafetería Jana · carta digital

Carta web estática para abrir desde el QR de la mesa. Se publica con GitHub Pages en `https://kasrawiiibit.github.io/jana-carta/` (`config.url`, siempre en minúsculas).

## Arranque de sesión
- Lee primero `SNAPSHOT.md` (estado actual) y el bloque `>RESUME HERE` de `BACKLOG.md`. No escanees el repo entero.
- Al terminar cada tarea, actualiza `CLAUDE.md`, `BACKLOG.md` y `SNAPSHOT.md`.

## Convenciones
- Sin frameworks ni paso de build: HTML + CSS + JS puro, subido tal cual. Existe `.nojekyll` en la raíz.
- Todo el contenido de la carta vive en `data/carta.js` (`window.CARTA = {...}`); las páginas HTML no llevan texto de platos escrito a mano.
- No se hace `fetch` de datos: la web funciona también abriendo el archivo en local (`file://`).
- Cada página HTML es una plantilla fina con `<body data-page="...">` que carga `data/carta.js`, `js/iconos.js` y `js/app.js`; `app.js` pinta el contenido.
- Rutas siempre relativas (la web vive en `/jana-carta/`, no en la raíz). Ningún `href`/`src` empieza por `/`.
- Fotos: `img/platos/<id>-600.webp` y `<id>-1200.webp` (platos con `webp: true` y `alt` descriptivo en los datos; `srcset` 600/1200, `lazy`, `width`/`height`), o `img/platos/<id>.jpg` en los que aún no tienen foto nueva; `img/local/<nombre>.jpg`. Si falta, `onerror` la sustituye por el marcador de marca; nunca una imagen rota. Los `.jpg` antiguos no se borran hasta que su plato tenga WebP verificado y Adam confirme tras el push.
- Procesado de fotos: originales en `fotos-originales/` (ignorada en git; revisión y puntuación en `fotos-originales/revision.md`). Foto elegida y recorte de cada plato en `scripts/fotos-seleccion.json`; `npm run procesar-fotos` (`scripts/procesar-fotos.mjs`, sharp) corrige orientación EXIF, quita metadatos (GPS incluido), recorta cuadrado 1:1 (encaja en fichas de 5:4 a 4:4,6 con `object-fit: cover`), aplica la misma corrección suave a todas y exporta WebP calidad 80 a 600 y 1200 px (< 200 KB la grande; si no, baja calidad y en último caso mediana 3 px). `--previa <carpeta>` saca antes/después sin tocar `img/platos/`. rembg no se usa salvo fondo feo en plato sólido; nunca en vasos o tazas de cristal.
- Prueba de estilos de foto: `.venv/bin/python scripts/prueba-estilos.py` (Pillow + numpy + rembg en `.venv/`, ignorado en git; se crea con `uv venv -p 3.12 .venv && uv pip install -p .venv/bin/python "rembg[cpu]" pillow numpy`; los modelos se descargan a `~/.u2net/`). Salida en `capturas/estilos/` (no se sube). No cambia la carta.
- Ver en el móvil: `npm run servir` (misma wifi; imprime la URL); con `-- --estilos` sirve también la prueba de estilos en `/estilos/`. Servidor compartido con capturas en `scripts/servidor.mjs`; no sirve `fotos-originales/`, `node_modules/`, `.git/`, `capturas/` ni `.claude/`.
- Precios con `pendiente: true` no muestran aviso al cliente; solo `console.warn` en index.html. Los actuales son orientativos aprobados por Adam (30/11); confirmar con Jana antes de imprimir QR.
- Plato: `explica` (qué es, línea en cursiva) va aparte de `descripcion`; `bebida` es texto libre ("té o café" en el Ftor es a propósito).
- `img/qr.svg` se regenera con `npm run qr` cada vez que cambie `config.url`. Si falta, o la URL lleva `TU_USUARIO`, qr.html muestra "QR pendiente" sin botón Imprimir.
- Alérgenos dudosos de platos que ya estaban llevan `revisar: true`. Nunca se publican alérgenos estimados: un plato sin alérgenos confirmados lleva `alergenos: []` y `alergenosPendientes: true`, la web dice "Consulta los alérgenos al personal" y el filtro nunca lo marca como apto (`check.sh` falla si lleva alérgenos puestos).
- Precios: los de la sesión de fotos (`fotos-originales/productos.json`) mandan, salvo los que Adam deja "por confirmar" (lista en `BACKLOG.md`): esos se quedan como estaban hasta que lo diga.
- Campos vacíos (`""`, `null`, `[]`) del local no se muestran.
- Colores solo desde variables CSS en `:root` de `css/styles.css` (`--crema`, `--papel`, `--chocolate`, `--dorado`, `--tinta-suave` para texto secundario). `check.sh` falla si hay un color fuera de `:root`. Dorado nunca para texto (2,67:1).
- Movimiento, solo tres piezas y todas apagadas con `prefers-reduced-motion`: fundido escalonado de fichas al entrar (JS pone `--retraso`; si se salta una con scroll rápido se muestran también las anteriores), View Transitions entre páginas (fundido corto; en ordenador la barra lateral queda quieta) y escala 0,97 al pulsar. Hover solo dentro de `(hover: hover) and (pointer: fine)`. Curvas `--ease-out`/`--ease-in-out` en `:root`.
- Cada página tiene un `<noscript>` generado por `scripts/sincronizar-noscript.mjs`; no se edita a mano.
- Git: commit al cerrar cada fase. Nunca `git push`: lo hace Adam tras revisar (hook PreToolUse lo bloquea).
- Antes de dar algo por terminado: `scripts/check.sh` pasa, skill `verificar-carta` (capturas con `npm run capturas`) y se revisa el diff.
- Hooks en `.claude/settings.json` → `.claude/hooks/`: tras cada Edit/Write corre `check.sh`; al parar, también; `git push` bloqueado (fallo cerrado sin `jq`; mensajes de commit que lo mencionan sí pasan).
- Lógica compartida de scripts: `scripts/cargar-carta.mjs` carga `data/carta.js` con `vm`.
- `fotos.html` (raíz) es una herramienta interna para la sesión de fotos: no se modifica salvo que Adam lo pida, no se enlaza desde la carta y lleva `noindex`. JSZip va de cdnjs con `integrity` SHA-384 y `crossorigin="anonymous"`: si se cambia de versión, recalcular el hash con el archivo descargado. Está en `INTERNAS` (`scripts/cargar-carta.mjs`): `check.sh` no la valida como página pero comprueba el `noindex` y que nada la enlace; `npm run noscript` no la toca y `npm run capturas` no la captura. Otra herramienta interna nueva se añade a esa lista.
- Capturas: `npm run capturas` (`scripts/capturas.mjs`, servidor propio; no `http.server`). Las páginas salen de `CARTA.secciones`; cualquier `.html` nuevo de la raíz también se captura (salvo los de `INTERNAS`).
- Skills de diseño en `.claude/skills/` (versiones en `skills-lock.json`): `design-taste-frontend` (Taste: composición de ordenador), `impeccable` (auditoría, crítica, pulido; sus guías se siguen a mano, no se ejecuta su binario descargable), `emil-design-eng` y `mobile-native` (Emil Kowalski: microinteracciones y tacto en móvil). Scroll Craft no se usa (la carta es multipágina). Las reglas de marca de este archivo mandan sobre las de las skills.
- Capturas en los 5 tamaños: `npm run capturas -- --salida capturas/despues --todas` (390×844, 375×667, 768×1024, 1440×900, 1920×1080). Tamaños a medida: `--vistas 390x844,1280x800`. El informe da por página las WebP cargadas y el peso.
