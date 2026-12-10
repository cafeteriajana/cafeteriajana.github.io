# Cafetería Jana · carta digital

Carta web estática que se abre desde el QR de la mesa. HTML, CSS y JavaScript sin frameworks ni paso de build: los archivos se suben tal cual a GitHub Pages. También funciona abriendo `index.html` directamente desde el disco.

Dirección: `https://cafeteriajana.github.io/` (repositorio `cafeteriajana/cafeteriajana.github.io`; la web vive en la raíz).

## Cambiar la carta

Todo el contenido está en **`data/carta.js`**. Las páginas HTML no llevan texto de platos.

- **Cambiar un precio**: edita `precio` (con punto: `4.50`). Si ya es el definitivo, borra `pendiente: true`.
- **Añadir un plato**: copia un plato de la misma sección y cambia `id`, `nombre`, `precio`, `descripcion` y `alergenos`. El `id` va en minúsculas con guiones (`tostada-queso`) y es también el nombre de su foto: `img/platos/tostada-queso.jpg`.
- **Alérgenos**: lista de ids (`"gluten"`, `"huevo"`, `"lacteos"`…; están todos al principio del archivo). Cuando cocina los confirme, borra `revisar: true`.
- **Datos del local**: dirección, enlace de Maps, teléfono, Instagram, wifi, terraza y horario. Lo que esté vacío no se muestra. Cuando el horario esté listo, rellénalo y pon `horarioPendiente: false`.
- **Teléfono**: después de cambiarlo, ejecuta `npm run noscript` para actualizar el aviso de las páginas sin JavaScript.

Después de cualquier cambio: `sh scripts/check.sh`.

## Fotos

Ver `img/README.md`. Lista de las que faltan: `sh scripts/fotos-pendientes.sh`.

## Herramientas (solo en tu ordenador)

Necesitan Node.js. La primera vez: `npm install` y, para las capturas, `npx playwright install chromium`.

| Comando | Qué hace |
|---|---|
| `sh scripts/check.sh` | Valida datos, enlaces, rutas relativas, colores y `<noscript>`. Avisa de precios pendientes, alérgenos por revisar y fotos que faltan. |
| `sh scripts/fotos-pendientes.sh` | Lista las fotos que faltan. |
| `npm run qr` | Genera `img/qr.svg` con `config.url`. |
| `npm run noscript` | Actualiza el bloque `<noscript>` de cada página. |
| `npm run capturas` | Capturas de todas las páginas en móvil y ordenador en `capturas/`, con comprobación de desbordamientos. |

## Imprimir el QR

1. `config.url` en `data/carta.js` ya apunta a `https://cafeteriajana.github.io/` y `img/qr.svg` está generado. Si cambia la dirección, edita `config.url` (en minúsculas).
2. Ejecuta `npm run qr` y sube el cambio.
3. Abre `qr.html`, pulsa **Imprimir** y elige papel A6 (105 × 148 mm) sin márgenes.

## Publicar en GitHub Pages

1. El repositorio es `cafeteriajana/cafeteriajana.github.io` (página de la organización: se sirve en la raíz).
2. En **Settings → Pages**, elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
3. A los pocos minutos estará en `https://cafeteriajana.github.io/`.

`.nojekyll` evita que GitHub procese los archivos. Todas las rutas son relativas: la web funciona en la raíz, en una subcarpeta o abriendo el archivo en local.
