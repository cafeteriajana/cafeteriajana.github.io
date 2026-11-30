# BACKLOG

## >RESUME HERE
Plan ejecutado entero (2026-11-30): fases 1–6 hechas y commiteadas, más los arreglos de la revisión del mismo día (hook anti-push, `:root` en check, capturas, `explica` en panes, QR pendiente). Pendiente de revisión y `git push` por Adam.
Siguiente paso: Adam da su usuario de GitHub → cambiar `TU_USUARIO` en `config.url` → `npm run qr` → commitear `img/qr.svg` → push → activar GitHub Pages. Antes de imprimir los QR, confirmar precios con Jana. Después, rellenar stubs (abajo) según lleguen los datos.

---

## Plan

### 1. Estructura de archivos
```
jana-carta/
├── .nojekyll
├── index.html            data-page="inicio"
├── desayunos.html        data-page="desayunos"
├── tostadas.html         data-page="tostadas"
├── panes.html            data-page="panes"
├── acompanar.html        data-page="acompanar"
├── bebidas.html          data-page="bebidas"
├── alergenos.html        data-page="alergenos"
├── local.html            data-page="local"
├── qr.html               data-page="qr"  (A6 imprimible)
├── data/carta.js         window.CARTA = {...}  ← único archivo a editar
├── css/styles.css        tokens, layout móvil, @media (min-width:960px), @media print
├── js/app.js             router por data-page + render de cada página
├── js/iconos.js          SVG: arco, sello de precio, 14 alérgenos, ✓, iconos UI
├── img/
│   ├── README.md         lista de fotos esperadas, tamaño, página
│   ├── qr.svg            generado; fuera del repo hasta tener el usuario real (qr.html muestra "QR pendiente")
│   ├── platos/.gitkeep
│   └── local/.gitkeep
├── scripts/
│   ├── check.sh          validación (ver §6)
│   ├── check.mjs         lógica del check en Node (carga carta.js con vm)
│   ├── cargar-carta.mjs  carga carta.js/iconos.js con vm; lo usan los demás scripts
│   ├── fotos-pendientes.sh
│   ├── sincronizar-noscript.mjs  npm run noscript
│   ├── capturas.mjs      npm run capturas: servidor propio + Playwright (sustituye a http.server, ver §6)
│   └── generar-qr.mjs    lee CARTA.config.url → img/qr.svg
├── package.json          solo herramientas (qrcode, playwright); la web no lo usa
├── package-lock.json     versiones exactas de esas herramientas
├── .claude/
│   ├── settings.json     hooks PreToolUse + PostToolUse + Stop
│   ├── hooks/
│   │   ├── bloquear-push.sh      PreToolUse (Bash): bloquea git push; fallo cerrado sin jq
│   │   ├── check-tras-editar.sh  PostToolUse (Edit|Write): check.sh
│   │   └── check-al-parar.sh     Stop: check.sh (guarda stop_hook_active)
│   └── skills/verificar-carta/SKILL.md
├── README.md  CLAUDE.md  BACKLOG.md  SNAPSHOT.md
```

Plantilla HTML (todas iguales salvo `data-page`, `<title>` y meta description):
```html
<body data-page="tostadas">
  <a class="skip" href="#contenido">Saltar al contenido</a>
  <div id="app"></div>
  <noscript>…</noscript>
  <script src="data/carta.js"></script>
  <script src="js/iconos.js"></script>
  <script src="js/app.js"></script>
</body>
```
`app.js` monta cabecera/barra lateral + `<main id="contenido">` + pie. El `<head>` sí lleva título y descripción por página (SEO y pestaña del navegador).

### 2. Modelo de datos (`data/carta.js`)
```js
window.CARTA = {
  config: { url: "https://<usuario>.github.io/jana-carta/", moneda: "€" },
  local: {
    nombre: "Jana", lema: "Desayunos y brunch marroquí",
    historia: { texto: "…", pendiente: true },
    direccion: "", mapsUrl: "", telefono: "", instagram: "",
    wifi: null, terraza: null,               // true/false; null = no se muestra
    fotos: ["fachada", "interior-1", "interior-2", "barra"],
    horario: { lun: [["08:00","13:00"]], …, dom: [] }   // varios tramos por día; [] = cerrado
  },
  alergenos: [ { id: "gluten", nombre: "Gluten" }, … 14 ],
  secciones: [
    { id: "desayunos", pagina: "desayunos.html", titulo: "Desayuno", cursiva: "& brunch",
      intro: "…", platos: [
        { id: "ftor", nombre: "Ftor", precio: 5.95, descripcion: "…",
          incluye: ["Huevos a la sartén", …], bebida: "té o café",
          alergenos: ["gluten","huevo"], revisar: true }
      ] },
    …
  ]
};
```
- Precio con `pendiente: true` en secciones 3–6. Los valores de este plan (tostadas 3,50; panes 2,00; acompañar 2,00–3,50; té vaso 1,80 / tetera 4,50; café 1,50; zumo 3,00) los sustituyen los de `data/carta.js`, aprobados por Adam (ver §8).
- `bebida` (texto libre) sustituye a `incluyeBebida: true`: la pastilla dice "Incluye " + `bebida`. El Ftor dice "té o café" a propósito, como en su cartel; los demás desayunos, "café o té marroquí".
- Plato: `id` (kebab, = nombre de foto), `nombre`, `precio`, `alergenos` obligatorios; `descripcion`, `explica` (panes: qué es, línea aparte en Cormorant cursiva bajo el nombre), `incluye`, `variantes` (té vaso/tetera como dos platos o como `variantes: [{nombre, precio}]` → elijo dos platos para que cada uno tenga su id y su foto), `pendiente`, `revisar` opcionales.
- Horario: hoy se calcula con `new Date().getDay()`; si cerrado, "Hoy cerrado · abrimos el <día> a las X".

### 3. Diseño común
- **Tokens**: `--crema #f4ebe1` fondo, `--papel #fbf6ef` fichas, `--chocolate #22150c` texto/botones, `--dorado #b8893d` solo líneas y detalles (dorado sobre crema no llega a AA para texto → nunca texto pequeño en dorado; para texto secundario uso un marrón medio ~#6b5443, contraste ≥ 4.5:1 que verificaré).
- **Tipos**: Great Vibes solo logo "Jana"; Cormorant Garamond títulos con `<em>` en la palabra clave; Jost texto. Google Fonts con `display=swap` + `preconnect`.
- **Ficha de plato** (`<article class="ficha">`):
  1. foto recortada en arco (`border-radius: 50% 50% 0 0 / 30% 30% 0 0` o `clip-path` SVG), `aspect-ratio: 4/3`, `loading="lazy"`, width/height 1200×900.
  2. número `01` en Cormorant pequeño + línea dorada fina.
  3. nombre (Cormorant, 1.6rem), descripción (Jost).
  4. iconos de alérgenos pequeños con `title` y texto oculto para lector de pantalla.
  5. sello de precio: SVG festoneado chocolate con borde dorado, precio en blanco crema, superpuesto en la esquina inferior de la foto.
- **Marcador de foto ausente**: `onerror` cambia el `<img>` por un `<div class="foto-vacia">` con fondo crema, arco en línea dorada (SVG) y el nombre del plato en Cormorant cursiva. `role="img"` + `aria-label`.
- **Separador**: línea dorada 1px con rombito central (SVG inline).
- **Animación única**: `IntersectionObserver` añade `.visible` → `opacity 0→1` + `translateY 12px→0`, 400 ms. Con `prefers-reduced-motion: reduce` las fichas salen visibles sin transición. Sin JS de observer (navegador viejo) todo visible.
- **Accesibilidad**: foco visible `outline 2px` chocolate con `offset 3px`, objetivos ≥ 44 px, `aria-current="page"` en la sección activa, `lang="es"`, skip link.

### 4. Navegación
- **Móvil (< 960 px)**: cabecera fija (altura 56 px) con logo "Jana" a la izquierda y, debajo, fila de pestañas de secciones desplazable con el dedo (`overflow-x: auto`, `scroll-snap`, la activa se centra sola al cargar). Esto es navegación, no carrusel de contenido. Alérgenos y El local también son pestañas. Las fichas en una columna.
- **Ordenador (≥ 960 px)**: grid `280px 1fr`, `max-width: 1280px` centrado. Barra lateral fija (`position: sticky; height: 100vh`) con logo grande, lema, lista numerada de secciones, separador, horario de hoy + enlace "Ver horario", enlace a Alérgenos y El local. A la derecha: titular grande (Cormorant ~5rem) con número de sección "02 —" y rejilla de fichas `repeat(auto-fill, minmax(300px, 1fr))` → 2 columnas a 960–1200, 3 a partir de ~1200.

### 5. Páginas
1. **Inicio**: hero a sangre con `fachada.jpg` (fallback `interior-1.jpg`, luego marcador) en arco grande; logo Great Vibes enorme, lema, pastilla "Abierto hoy de 08:00 a 13:00". Debajo, rejilla de botones grandes de sección (foto en arco del primer plato de la sección + número + título), y dos accesos destacados "Alérgenos" y "El local". `console.warn` con la lista de precios pendientes. Ordenador: hero ocupa la columna derecha, barra lateral igual que el resto.
2. **Desayunos y brunch**: titular "Desayuno *Beldi*… / Brunch *Jana*" → titular de sección "Desayunos & *brunch*". Fichas más ricas: lista "Incluye" con ✓ dorado y pastilla chocolate "Incluye café o té marroquí". En ordenador, 2 columnas (fichas largas).
3. **Tostadas**: "Nuestras *tostadas*", 4 fichas.
4. **Panes marroquíes**: "Panes *marroquíes*"; cada ficha con línea `explica` (msemen: torta hojaldrada a la plancha; harcha: pan de sémola; baghrir: crepe de mil agujeros).
5. **Para acompañar**: "Para *acompañar*", 4 fichas.
6. **Bebidas**: "Para *beber*": té marroquí vaso, té marroquí tetera, café, zumo de naranja natural.
7. **Alérgenos**: filtro "No puedo tomar…" = 14 chips toggle (`<button aria-pressed>`) con icono; al marcar, cada plato muestra "Apto" / "Contiene: …" y los no aptos se atenúan. Ordenador: `<table>` con cabecera fija, filas = platos agrupados por sección, columnas = 14 iconos (con `<th scope="col">` y nombre visible rotado o en tooltip + leyenda). Móvil: una ficha por plato con sus iconos y nombres. Alérgenos con `revisar` marcados internamente (no se muestran al cliente; solo en check y console). Pie: "Si tienes alguna alergia o intolerancia, consulta a nuestro personal."
8. **El local**: "Nuestra *historia*" + texto; galería 3–4 fotos en rejilla (no slider; en móvil 2×2); horario semanal en `<dl>` con hoy resaltado; dirección + botón "Cómo llegar" (Maps), teléfono `tel:`, Instagram, wifi/terraza como pastillas. Cada bloque solo si el dato existe.
9. **qr.html**: A6 (105×148 mm) con `@page { size: A6; margin: 0 }`, logo, `img/qr.svg` grande, "Escanea y mira nuestra carta", @instagram. Botón "Imprimir" oculto al imprimir.

### 6. Herramientas
- **QR**: `scripts/generar-qr.mjs` con npm `qrcode` (`npm install` una vez). Lee `CARTA.config.url` cargando `data/carta.js` con `vm`, escribe `img/qr.svg` (colores chocolate sobre papel). `npm run qr`.
- **check.sh** → `node scripts/check.mjs`: (a) carta.js carga sin errores y define `window.CARTA`; (b) todos los `href`/`src` internos de los HTML y los `pagina` de los datos existen; (c) cada plato tiene `id` único, `nombre`, `precio` numérico y `alergenos` (array de ids válidos); (d) ningún `href`/`src`/`url()` empieza por `/` en HTML, CSS y JS. Exit ≠ 0 con mensaje claro. Avisos (no errores): precios pendientes, alérgenos a revisar, fotos que faltan.
- **fotos-pendientes.sh**: recorre ids de platos + fotos del local y lista las que no existen en `img/`.
- **Hooks** (`.claude/settings.json` → `.claude/hooks/*.sh`): `PreToolUse` (Bash) bloquea `git push` analizando cada subcomando (salta `VAR=`, `-C <dir>`, `-c x=y`; ignora texto entre comillas y heredocs, así un mensaje de commit puede decir "git push"; `sh -c`/`bash -lc`/`eval` con push dentro sí se bloquea); sin `jq` o si falla, bloquea cualquier comando que contenga "push". `PostToolUse` con matcher `Edit|Write` → `scripts/check.sh`, si falla exit 2 para que el error vuelva a Claude. `Stop` → `check.sh`; si falla exit 2 (con guarda `stop_hook_active` para no entrar en bucle).
- **Skill verificar-carta**: check.sh → `npm run capturas` (`scripts/capturas.mjs`, que sustituye a `python3 -m http.server` + `npx playwright`: levanta su propio servidor bajo `/jana-carta/` y saca la lista de páginas de `CARTA.secciones` + inicio/alérgenos/local/qr + cualquier otro `.html` de la raíz) → Playwright captura cada página a 390×844, 375×667 y 1440×900 → comprueba `document.documentElement.scrollWidth <= innerWidth` y elementos que se salen → informe con rutas de capturas y salida literal del check.

### 7. Fases de trabajo
1. `.gitignore` + `data/carta.js` + `css/styles.css` + `js/iconos.js` + `js/app.js` (layout, ficha, inicio) + `index.html`.
2. Las 5 páginas de carta.
3. Alérgenos (iconos, tabla, filtro).
4. El local + qr.html + generar-qr.
5. check.sh, fotos-pendientes.sh, sincronizar-noscript.mjs, hooks (PostToolUse, Stop, PreToolUse anti-push), skill; img/README.md.
6. README.md, verificación con capturas, revisión del diff, actualizar memoria.

### 8. Decisiones del dueño (2026-11-30)
- Usuario de GitHub: `TU_USUARIO` → `config.url = "https://TU_USUARIO.github.io/jana-carta/"`. Parece un marcador sin sustituir: confirmar con Adam antes de generar el QR definitivo. Mientras tanto `img/qr.svg` no está en el repo y `qr.html` muestra "QR pendiente" sin botón Imprimir (también si `config.url` lleva `TU_USUARIO`).
- Precios: precios orientativos aprobados por Adam el 30/11, a confirmar con Jana antes de imprimir los QR. Son los de `data/carta.js` y siguen con `pendiente: true`.
- Horario: pendiente (lo confirma Adam el 2026-12-01). En datos: `horario` con los 7 días vacíos y `horarioPendiente: true`. Mientras esté pendiente no se muestra "Abierto hoy…" ni el horario semanal (campo vacío = no se muestra).
- Té marroquí: dos fichas, `te-vaso` y `te-tetera`.

### 9. Añadidos aprobados (2026-11-30)
1. **`.gitignore`**: `node_modules/` y la carpeta de capturas de Playwright (`capturas/`).
2. **Hook PreToolUse** en `.claude/settings.json`, matcher `Bash`: si el comando contiene `git push`, exit 2 con el mensaje `El push lo hace Adam tras revisar`. Los commits sí están permitidos.
3. **`<noscript>`** en cada página: "Activa JavaScript para ver la carta" + teléfono del local si está relleno.
   - Problema: `<noscript>` es HTML estático y no puede leer `data/carta.js` sin JS.
   - Solución: `scripts/sincronizar-noscript.mjs` (`npm run noscript`) reescribe el bloque entre `<!-- noscript:inicio -->` y `<!-- noscript:fin -->` de cada HTML con el teléfono de `carta.js`. `check.sh` falla si algún `<noscript>` no coincide con los datos, así no se queda desfasado. Es la única excepción a "sin texto escrito a mano" y está generada.
4. **Flujo de trabajo**: ejecutar fase por fase; al acabar cada una, `git commit` y actualizar `>RESUME HERE`. Al terminar: skill `verificar-carta`, enseñar capturas y diff, actualizar CLAUDE.md, BACKLOG.md y SNAPSHOT.md.

---

## Bugs
_(ninguno)_

## Stubs pendientes
- `config.url` con `TU_USUARIO`: cuando Adam dé su usuario, cambiarlo, `npm run qr` y commitear `img/qr.svg`.
- Horario: lo confirma Adam el 2026-12-01 → rellenar `horario` y `horarioPendiente: false`.
- Precios de tostadas, panes, acompañar y bebidas (`pendiente: true`): orientativos aprobados por Adam el 30/11, a confirmar con Jana antes de imprimir los QR.
- Alérgenos estimados por ingredientes en los 19 platos (`revisar: true`): confirmar con cocina. Dudas concretas: mantequilla en msemen/harcha, huevo en baghrir, soja/avellana en la crema de cacao, frutos de cáscara en la granola, sulfitos en el aliño de aceitunas.
- Texto "Nuestra historia" provisional.
- Datos del local vacíos: dirección, Maps, teléfono, Instagram, wifi, terraza, horario.
- Fotos: las 23 pendientes (`sh scripts/fotos-pendientes.sh`, tamaños en `img/README.md`).

## Ideas futuras
- Versión en catalán e inglés.
- Dominio propio.
- Marcar platos agotados.
- Enlazar el QR de cada mesa a un sistema de comandas más adelante.
