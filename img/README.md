# Fotos

Sube las fotos con estos nombres exactos (minúsculas, sin tildes, .jpg). Mientras falte una, la web muestra el marcador de marca en su lugar; nunca una imagen rota.

- **Platos**: `img/platos/<id>.jpg`, horizontal 4:3, 1200×900 px, menos de 250 KB.
- **Local**: `img/local/<nombre>.jpg`, 1200×900 px (la galería recorta en vertical, deja el motivo centrado).

Para ver cuáles faltan: `sh scripts/fotos-pendientes.sh`.

## Platos

| Archivo | Plato | Página |
|---|---|---|
| `platos/ftor.jpg` | Ftor | desayunos.html (también botón en inicio) |
| `platos/desayuno-beldi.jpg` | Desayuno Beldi | desayunos.html |
| `platos/mini-brunch-jana.jpg` | Mini Brunch Jana | desayunos.html |
| `platos/brunch-jana.jpg` | Brunch Jana | desayunos.html |
| `platos/tostada-chocolate-platano.jpg` | Chocolate y plátano | tostadas.html (también botón en inicio) |
| `platos/tostada-tomate-huevo.jpg` | Tomate y huevo | tostadas.html |
| `platos/tostada-salmon-aguacate.jpg` | Salmón y aguacate | tostadas.html |
| `platos/tostada-atun.jpg` | Atún | tostadas.html |
| `platos/msemen.jpg` | Msemen | panes.html (también botón en inicio) |
| `platos/harcha.jpg` | Harcha | panes.html |
| `platos/baghrir.jpg` | Baghrir | panes.html |
| `platos/huevos-sarten.jpg` | Huevos a la sartén | acompanar.html (también botón en inicio) |
| `platos/yogur-granola.jpg` | Yogur con granola | acompanar.html |
| `platos/miel-mermelada-queso.jpg` | Miel, mermelada y queso crema | acompanar.html |
| `platos/aceitunas.jpg` | Aceitunas | acompanar.html |
| `platos/te-vaso.jpg` | Té marroquí (vaso) | bebidas.html (también botón en inicio) |
| `platos/te-tetera.jpg` | Té marroquí (tetera) | bebidas.html |
| `platos/cafe.jpg` | Café | bebidas.html |
| `platos/zumo-naranja.jpg` | Zumo de naranja natural | bebidas.html |

## Local

| Archivo | Dónde sale |
|---|---|
| `local/fachada.jpg` | local.html (galería); portada de index.html |
| `local/interior-1.jpg` | local.html (galería); portada de index.html si falta fachada |
| `local/interior-2.jpg` | local.html (galería) |
| `local/barra.jpg` | local.html (galería) |

`qr.svg` se genera con `npm run qr`; no se edita a mano.
