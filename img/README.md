# Fotos

Mientras falte una foto, la web muestra el marcador de marca en su lugar; nunca una imagen rota.
Para ver cuáles faltan: `sh scripts/fotos-pendientes.sh`.

## Platos
- **Foto nueva** (plato con `webp: true` y `alt` en `data/carta.js`): `img/platos/<id>-600.webp` y `<id>-1200.webp`, cuadradas. No se suben a mano: se generan con `npm run procesar-fotos` a partir de `fotos-originales/` (no se sube a git) y de `scripts/fotos-seleccion.json` (foto elegida y recorte). Ver `CLAUDE.md`.
- **Foto antigua** (sin `webp`): `img/platos/<id>.jpg`. Se borra cuando su plato tenga la WebP verificada.

## Local
`img/local/<nombre>.jpg`, 1200×900 px (la galería recorta en vertical, deja el motivo centrado).

| Archivo | Dónde sale |
|---|---|
| `local/fachada.jpg` | local.html (galería); portada de index.html |
| `local/interior-1.jpg` | local.html (galería); portada de index.html si falta fachada |
| `local/interior-2.jpg` | local.html (galería) |
| `local/barra.jpg` | local.html (galería) |

`qr.svg` se genera con `npm run qr`; no se edita a mano.
