// Fotos de los platos (2026-12-11): todas de COMida en la MISMA proporción 4:3 (RATIO; menos comida recortada en conjunto que 3:2:
// pérdida media 26 % frente a 31 %). Se recorta solo lo necesario para llegar a 4:3, con la comida centrada (FOCO ajusta el
// centro del recorte por foto: [x, y] en fracción, 0,5 = centro), con la orientación EXIF correcta, a WebP de 600 y 1200 px de
// ancho (nunca se agranda), sin metadatos. Las bebidas transparentes no pasan por aquí.
// Uso: npm run fotos-completas [-- --solo id,id]
// Fuente de cada plato: FUENTES (carpeta fotos-originales/). Las bebidas con fondo transparente (`transparente: true` en
// carta.js) NO pasan por aquí: se quedan con su WebP con alfa de img/platos/ (vaso centrado y entero), que la web pone sobre
// un rectángulo crema redondeado. Escribe img/platos/<id>-600.webp y -1200.webp y data/fotos.js (tamaño de cada foto).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { cargar, raiz } from "./cargar-carta.mjs";

const FUENTES = {
  "brunch-jana": "aprobadas/brunch-jana-nueva-2.jpg",
  "mini-brunch-jana": "aprobadas/mini-brunch-jana.jpg",
  "yogur-granola": "aprobadas/yogur-granola.jpg",
  "ftor": "aprobadas/ftor-nueva-2.jpg",
  "tostada-atun": "aprobadas/tostada-atun.jpg",
  "tostada-francesa": "aprobadas/tostada-francesa-nueva.jpg",
  "tostada-tomate-huevo": "aprobadas/tostada-huevo.jpg",
  "tostada-salmon-aguacate": "aprobadas/tostada-salmon.jpg",
  "msemen": "aprobadas/msemen-nueva.jpg",
  "desayuno-beldi": "aprobadas/beldi-nueva.jpg",
  "harcha": "aprobadas/harcha.jpg",
  "bikini": "aprobadas/bikini.jpg",
  "msemen-relleno": "aprobadas/msemen-relleno.jpg",
  "sfenj": "aprobadas/sfenj.jpg",
  "pastela-brewat": "aprobadas/brewat.jpg",
  "tostada-chocolate-platano": "aprobadas/tostada-chocolate.jpg",
  "bizcocho-chocolate": "aprobadas/bizcocho-chocolate.png",
  "mini-pizzas": "aprobadas/minipizza.png",
  "taco-frances": "aprobadas/taco-frances.png",
  "bocadillos-vegetales": "aprobadas/bocatas.png",
  "bocadillos-embutido": "aprobadas/bocatas-embutido.png",
  "bocadillo": "aprobadas/bocadillo.png",
  "magdalenas": "retocadas/IMG_9105.jpg",
  "roll-nutella-pistacho": "aprobadas/roll-foto.jpg",
  "tortitas-pistacho": "nuevas/tortitas-pistacho.jpg",
  "minidulces": "aprobadas/minidulces.jpg",
  "cheesecake": "aprobadas/cheesecake.jpg",
  "crepe": "aprobadas/crepe.jpg"
};
const RATIO = 4 / 3;
const FOCO = { "yogur-granola": [0.5, 0.45], "tortitas-pistacho": [0.5, 0.55], "taco-frances": [0.46, 0.5], "roll-nutella-pistacho": [0.5, 0.22], "minidulces": [0.5, 0.58] };
// Collage de varios productos: se recorta el panel que mejor representa el plato (alto = fracción del alto de la foto); la foto ampliada enseña el collage entero.
const PANEL = { "bikini": 0.31, "roll-nutella-pistacho": 0.44 };
const solo = process.argv.includes("--solo") ? process.argv[process.argv.indexOf("--solo") + 1].split(",") : null;
const { CARTA } = cargar();
const platos = CARTA.secciones.flatMap((s) => s.platos).filter((p) => p.webp);
const medidas = {}, grandes = {};
const carpeta = path.join(raiz, "img", "platos");

async function webp(buf, ancho, sinAlfa) {
  for (const q of [80, 74, 68, 62]) {
    const out = await sharp(buf).resize({ width: ancho, withoutEnlargement: true }).webp({ quality: q }).toBuffer({ resolveWithObject: true });
    if (out.data.length < 200 * 1024 || ancho < 1200 || q === 62) return out;
  }
}
for (const p of platos) {
  if (p.transparente) {   // se queda con su WebP con alfa; solo se mide
    const m = await sharp(path.join(carpeta, `${p.id}-1200.webp`)).metadata();
    medidas[p.id] = [m.width, m.height]; grandes[p.id] = [m.width, m.height];   // la foto ampliada es la misma (vaso entero)
    continue;
  }
  const fuente = FUENTES[p.id];
  if (!fuente) { console.error(`✗ ${p.id}: sin fuente en FUENTES`); process.exitCode = 1; continue; }
  const orig = path.join(raiz, "fotos-originales", fuente);
  if (solo && !solo.includes(p.id)) { const m = await sharp(path.join(carpeta, `${p.id}-1200.webp`)).metadata(); medidas[p.id] = [m.width, m.height];
    const g = await sharp(path.join(carpeta, `${p.id}-completa-1200.webp`)).metadata(); grandes[p.id] = [g.width, g.height]; continue; }
  const rot = await sharp(orig).rotate().toBuffer();   // EXIF → orientación correcta
  const { width: W, height: H } = await sharp(rot).metadata();
  const AH = PANEL[p.id] ? Math.round(H * PANEL[p.id]) : null;
  const cw = AH ? Math.round(AH * RATIO) : W / H > RATIO ? Math.round(H * RATIO) : W, ch = AH || (W / H > RATIO ? H : Math.round(W / RATIO));
  const [fx, fy] = FOCO[p.id] || [0.5, 0.5];
  const left = Math.max(0, Math.min(W - cw, Math.round(fx * W - cw / 2))), top = Math.max(0, Math.min(H - ch, Math.round(fy * H - ch / 2)));
  // Foto ampliada: la foto ORIGINAL COMPLETA (sin el recorte 4:3), solo redimensionada a 1200 px de ancho.
  const comp = await webp(rot, 1200);
  fs.writeFileSync(path.join(carpeta, `${p.id}-completa-1200.webp`), comp.data);
  grandes[p.id] = [comp.info.width, comp.info.height];
  const buf = await sharp(rot).extract({ left, top, width: cw, height: ch }).toBuffer();
  if (cw < W || ch < H) console.log(`  recorte ${p.id}: ${Math.round((1 - (cw * ch) / (W * H)) * 100)} % de la foto`);
  let grande;
  for (const ancho of [1200, 600]) {
    const o = await webp(buf, ancho);
    fs.writeFileSync(path.join(carpeta, `${p.id}-${ancho}.webp`), o.data);
    if (ancho === 1200) grande = o;
    else console.log(`✓ ${p.id} (${fuente}): ${grande.info.width}×${grande.info.height} · ${Math.round(grande.data.length / 1024)} KB / ${Math.round(o.data.length / 1024)} KB`);
  }
  medidas[p.id] = [grande.info.width, grande.info.height];
}
const txt = `/* Tamaño (ancho, alto) de la foto grande de cada plato: lo genera npm run fotos-completas; no se edita a mano. */\nwindow.FOTOS = {\n${Object.entries(medidas).map(([id, m]) => `  "${id}": [${m[0]}, ${m[1]}]`).join(",\n")}\n};\n/* Foto ampliada (completa, sin recorte): img/platos/<id>-completa-1200.webp; en las bebidas, la misma -1200.webp. */\nwindow.FOTOS_GRANDES = {\n${Object.entries(grandes).map(([id, m]) => `  "${id}": [${m[0]}, ${m[1]}]`).join(",\n")}\n};\n`;
fs.writeFileSync(path.join(raiz, "data", "fotos.js"), txt);
console.log(`data/fotos.js: ${Object.keys(medidas).length} fotos`);
