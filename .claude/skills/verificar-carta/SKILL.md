---
name: verificar-carta
description: Verifica la carta de Jana antes de dar algo por terminado: pasa scripts/check.sh, hace capturas de todas las páginas en móvil (390×844, 375×667) y ordenador (1440×900) con Playwright y comprueba que nada se sale de la pantalla. Úsala al cerrar una fase, tras cambiar datos, estilos o app.js, o cuando Adam pida capturas.
---

# Verificar la carta

1. Ejecuta `sh scripts/check.sh`. Copia su salida literal en el informe. Si falla, arregla los errores y repite; no sigas con las capturas hasta que pase.
2. Si no existe `node_modules/playwright`, ejecuta `npm install` y `npx playwright install chromium` (una sola vez).
3. Ejecuta `npm run capturas` (`scripts/capturas.mjs`). El script levanta su propio servidor estático bajo `/jana-carta/` (igual que GitHub Pages) y, para cada página y tamaño:
   - guarda `capturas/<pagina>-<ancho>x<alto>.png` (página completa),
   - comprueba `document.documentElement.scrollWidth <= innerWidth`,
   - lista elementos que se salen por los lados (salvo dentro de `.nav-lista` y `.tabla-scroll`, que desplazan a propósito),
   - lista imágenes rotas, botones/enlaces de menos de 44 px y errores de consola.
   Escribe el resumen en `capturas/informe.json`. Exit 1 si hay algún problema.
4. Abre con Read al menos una captura de móvil y una de ordenador por página que hayas tocado y míralas: legibilidad, sello de precio, fotos ausentes con marcador de marca, pestaña activa visible.
5. Informe para Adam:
   - salida literal de `sh scripts/check.sh`,
   - tabla página × tamaño con ✓/✗ y los problemas de `capturas/informe.json`,
   - rutas de las capturas revisadas,
   - lo que hayas arreglado y lo que quede pendiente.

`capturas/` está en `.gitignore`: no se sube.
