// Capturas de todas las páginas en móvil y ordenador + comprobaciones de desbordamiento.
// Uso: npm run capturas  (requiere `npm install` y `npx playwright install chromium` una vez)
//      npm run capturas -- --salida capturas/despues --todas   (5 tamaños: 390, 375, 768, 1440, 1920)
//      npm run capturas -- --vistas 390x844,1280x800           (solo esos tamaños)
//      npm run capturas -- --idioma es --paginas index,dulces  (idioma ca|es|en y solo esas páginas; por defecto ca y todas)
// Escribe <salida>/<pagina>-<ancho>x<alto>.png y <salida>/informe.json. Exit 1 si hay problemas.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { cargar, raiz, INTERNAS } from "./cargar-carta.mjs";
import { crearServidor } from "./servidor.mjs";

const args = process.argv.slice(2);
const iSalida = args.indexOf("--salida");
const valor = (n) => (args.indexOf(n) >= 0 ? args[args.indexOf(n) + 1] : null);
const idioma = valor("--idioma");
const soloPaginas = valor("--paginas") ? valor("--paginas").split(",") : null;
const salida = path.resolve(raiz, iSalida >= 0 ? args[iSalida + 1] : "capturas");
// Páginas: inicio, una por sección de data/carta.js, las que pinta app.js sin sección
// y cualquier otro .html de la raíz, para que una página nueva no se quede sin capturar
// (salvo las herramientas internas de INTERNAS).
const { CARTA } = cargar();
const PAGINAS = [...new Set([
  "index",
  ...CARTA.secciones.map((s) => s.pagina.replace(/\.html$/, "")),
  "alergenos", "local", "qr",
  ...fs.readdirSync(raiz).filter((f) => f.endsWith(".html") && !INTERNAS.includes(f)).map((f) => f.slice(0, -5)).sort()
])].filter((p) => fs.existsSync(path.join(raiz, p + ".html")) && (!soloPaginas || soloPaginas.includes(p)));
// --vistas 390x844,1280x800 sustituye a la lista por defecto.
const vistasArg = args.indexOf("--vistas") >= 0 ? args[args.indexOf("--vistas") + 1] : null;
const VISTAS = vistasArg ? vistasArg.split(",").map((v) => { const [width, height] = v.split("x").map(Number); return { width, height }; }) : [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
  ...(args.includes("--todas") ? [{ width: 768, height: 1024 }] : []),
  { width: 1440, height: 900 },
  ...(args.includes("--todas") ? [{ width: 1920, height: 1080 }] : [])
];
const servidor = crearServidor();
await new Promise((ok) => servidor.listen(0, "127.0.0.1", ok));
const base = `http://127.0.0.1:${servidor.address().port}/`;

fs.mkdirSync(salida, { recursive: true });
const navegador = await chromium.launch();
const informe = [];
const rel = (f) => path.relative(raiz, f);
let fallos = 0;

for (const vista of VISTAS) {
  const ctx = await navegador.newContext({ viewport: vista, deviceScaleFactor: vista.width < 960 ? 2 : 1 });
  // Idioma de la carta (se guarda en localStorage "jana-idioma"); sin --idioma, el de por defecto (catalán).
  if (idioma) await ctx.addInitScript((l) => { try { localStorage.setItem("jana-idioma", l); } catch (e) {} }, idioma);
  // La pantalla de carga sale al cargar la portada: las capturas no la quieren.
  await ctx.addInitScript(() => { try { sessionStorage.setItem("jana-sin-entrada", "1"); } catch (e) {} });
  for (const p of PAGINAS) {
    const page = await ctx.newPage();
    const errores = [];
    page.on("pageerror", (e) => errores.push(String(e)));
    // Las fotos que faltan dan 404 a propósito (las sustituye el marcador): no cuentan como error.
    page.on("console", (m) => { if (m.type() === "error" && !(m.location().url || "").includes("/img/")) errores.push(m.text()); });
    page.on("requestfailed", (r) => { if (!r.url().includes("/img/")) errores.push("Falló " + r.url()); });
    // Las fotos WebP sí tienen que existir siempre (solo los JPG antiguos pueden faltar).
    page.on("response", (r) => { if (r.status() >= 400 && r.url().split("?")[0].endsWith(".webp")) errores.push(`${r.status()} ${r.url()}`); });
    const peso = () => page.evaluate(() => Math.round(performance.getEntriesByType("resource").concat(performance.getEntriesByType("navigation")).reduce((s, e) => s + (e.transferSize || 0), 0) / 1024));
    await page.goto(base + p + ".html", { waitUntil: "networkidle" });
    const pesoInicial = await peso();
    // Página completa: que las fotos diferidas (loading="lazy") también salgan en la captura.
    await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = "eager"; }));
    await page.waitForLoadState("networkidle");
    // Esperar a que todas las fotos terminen (bien o mal) y estén decodificadas: si no, salen huecos en la captura.
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 });
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
    await page.evaluate(() => document.querySelectorAll(".ficha").forEach((f) => f.classList.add("visible")));
    await page.waitForTimeout(300);
    const pesoTotal = await peso();
    const r = await page.evaluate(() => {
      const ancho = window.innerWidth;
      const dentroDeScroll = (el) => el.closest(".nav-lista, .tabla-scroll");
      const salen = [...document.querySelectorAll("body *")]
        .filter((el) => !dentroDeScroll(el) && el.getClientRects().length)
        .filter((el) => { const b = el.getBoundingClientRect(); return b.right > ancho + 1 || b.left < -1; })
        .filter((el) => !el.classList.contains("sr") && !el.classList.contains("skip"))
        .slice(0, 10)
        .map((el) => el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""));
      const rotas = [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src"));
      const pequenos = [...document.querySelectorAll("a, button")]
        .filter((el) => el.getClientRects().length && !el.classList.contains("skip"))
        .filter((el) => { const b = el.getBoundingClientRect(); return b.height < 43.5 && b.width > 0; })
        .slice(0, 10)
        .map((el) => el.textContent.trim().slice(0, 30) + " (" + Math.round(el.getBoundingClientRect().height) + "px)");
      const webp = [...document.querySelectorAll('img[src*=".webp"]')];
      const webpOk = webp.filter((i) => i.complete && i.naturalWidth > 0).length;
      const usadas = [...new Set(webp.map((i) => (i.currentSrc.match(/-(600|1200)\.webp(\?|$)/) || [])[1]).filter(Boolean))].join("/");
      return { scrollWidth: document.documentElement.scrollWidth, ancho, salen, rotas, pequenos, webp: webp.length, webpOk, usadas };
    });
    const archivo = path.join(salida, `${p}-${vista.width}x${vista.height}.png`);
    await page.screenshot({ path: archivo, fullPage: true });
    const problemas = [];
    if (r.scrollWidth > r.ancho) problemas.push(`scroll horizontal: scrollWidth ${r.scrollWidth} > ${r.ancho}`);
    if (r.salen.length) problemas.push("elementos que se salen: " + r.salen.join(", "));
    if (r.rotas.length) problemas.push("imágenes rotas: " + r.rotas.join(", "));
    if (r.pequenos.length) problemas.push("objetivos < 44 px: " + r.pequenos.join(", "));
    if (errores.length) problemas.push("errores: " + errores.join(" | "));
    fallos += problemas.length;
    if (r.webpOk < r.webp) problemas.push(`fotos WebP sin cargar: ${r.webp - r.webpOk} de ${r.webp}`);
    const datos = `${r.webpOk}/${r.webp} WebP${r.usadas ? " (" + r.usadas + ")" : ""} · ${pesoInicial} KB al abrir · ${pesoTotal} KB con todas las fotos`;
    informe.push({ pagina: p, vista: `${vista.width}x${vista.height}`, captura: path.relative(raiz, archivo), pesoInicialKB: pesoInicial, pesoTotalKB: pesoTotal, webp: `${r.webpOk}/${r.webp}`, problemas });
    console.log(`${problemas.length ? "✗" : "✓"} ${p} ${vista.width}x${vista.height} · ${datos}${problemas.length ? "\n    " + problemas.join("\n    ") : ""}`);
    await page.close();
  }
  await ctx.close();
}

await navegador.close();
servidor.close();
fs.writeFileSync(path.join(salida, "informe.json"), JSON.stringify(informe, null, 2));
console.log(fallos ? `\n${fallos} problema(s). Informe: ${rel(path.join(salida, "informe.json"))}` : `\nSin problemas. Capturas en ${rel(salida)}/`);
process.exit(fallos ? 1 : 0);
