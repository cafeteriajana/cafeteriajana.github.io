# Fotos

Un plato sin foto nueva sale como tarjeta de texto (sin hueco de foto). Si una foto falla al cargar, la web muestra el marcador de marca; nunca una imagen rota.
Para ver cuáles faltan: `sh scripts/fotos-pendientes.sh`.

## Platos
- **Foto nueva** (plato con `webp: true` y `alt` en `data/carta.js`): `img/platos/<id>-600.webp` y `<id>-1200.webp`, cuadradas. No se suben a mano: `npm run fotos-v1` y `node scripts/procesar-fotos.mjs --estilo auto` a partir de `fotos-originales/` (no se sube a git). Ver `CLAUDE.md`.
- Ya no hay fotos antiguas (`<id>.jpg`, generadas con IA): se borraron en la entrega v1.

## Local
Aún no hay fotos del local (`local.fotos: []` en los datos): la galería de local.html no sale y la portada usa la foto de un plato. Cuando las haya: `img/local/<nombre>.jpg`, 1200×900 px, y su nombre en `local.fotos`.

`qr.svg` se genera con `npm run qr`; no se edita a mano.
