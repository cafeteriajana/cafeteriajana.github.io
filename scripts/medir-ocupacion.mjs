// Mide en capturas reales qué parte del arco (la foto visible en la ficha) ocupa cada producto.
// Uso: node scripts/medir-ocupacion.mjs [--cajas fotos-originales/auto/decisiones.json] [--vistas 390x844,768x1024,1280x800,1440x900]
//      [--salida capturas/ocupacion.json] [--url http://127.0.0.1:8080/jana-carta/]
// La caja del producto (caja_rel, fracción del ancho y del alto de la foto exportada) la escribe scripts/fotos-v1.py en
// decisiones.json. Con object-fit: cover se calcula la parte de la foto que se ve y, dentro de ella, el % de ancho y de
// alto que ocupa el producto y si queda cortado. Necesita el servidor (npm run servir).
import fs from "node:fs";
import { chromium } from "playwright";
import { cargar } from "./cargar-carta.mjs";

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const cajas = JSON.parse(fs.readFileSync(arg("--cajas", "fotos-originales/auto/decisiones.json"), "utf8"));
const vistas = arg("--vistas", "390x844,768x1024,1280x800,1440x900").split(",").map((v) => v.split("x").map(Number));
const url = arg("--url", "http://127.0.0.1:8080/jana-carta/");
const salida = arg("--salida", "capturas/ocupacion.json");
const C = cargar().CARTA;
const res = [];
const b = await chromium.launch();
for (const [w, h] of vistas) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const s of C.secciones) {
    await p.goto(url + s.pagina);
    await p.evaluate(async () => { for (const i of document.images) { i.loading = "eager"; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; }); } });
    const fotos = await p.$$eval(".ficha-foto img", (ims) => ims.map((i) => {
      const r = i.getBoundingClientRect();
      return { src: i.currentSrc || i.src, w: r.width, h: r.height, nw: i.naturalWidth, nh: i.naturalHeight };
    }));
    for (const f of fotos) {
      const id = (f.src.match(/platos\/(.+?)-(600|1200)\.webp/) || [])[1];
      const c = cajas[id]?.caja_rel;
      if (!c || !f.nw) { res.push({ vista: w, seccion: s.id, id, falta: true }); continue; }
      const esc = Math.max(f.w / f.nw, f.h / f.nh);
      const vw = f.w / (f.nw * esc), vh = f.h / (f.nh * esc);           // parte visible (fracción de la foto)
      const vx0 = 0.5 - vw / 2, vy0 = 0.5 - vh / 2, vx1 = vx0 + vw, vy1 = vy0 + vh;
      const ancho = (Math.min(c[2], vx1) - Math.max(c[0], vx0)) / vw;
      const alto = (Math.min(c[3], vy1) - Math.max(c[1], vy0)) / vh;
      const t = 0.004;
      const cortado = c[0] < vx0 - t || c[2] > vx1 + t || c[1] < vy0 - t || c[3] > vy1 + t;
      res.push({ vista: w, seccion: s.id, id, ancho: +(ancho * 100).toFixed(1), alto: +(alto * 100).toFixed(1),
                 ocupa: +(Math.max(ancho, alto) * 100).toFixed(1), cortado, arco: `${Math.round(f.w)}×${Math.round(f.h)}` });
    }
  }
  await p.close();
}
await b.close();
fs.writeFileSync(salida, JSON.stringify(res, null, 1));
for (const r of res) if (!r.falta) console.log(`${r.vista}\t${r.id}\t${r.ancho}%\t${r.alto}%\t${r.cortado ? "CORTADO" : ""}`);
