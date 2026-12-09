// Procesa las fotos de los platos: fotos-originales/ → img/platos/<id>-600.webp y <id>-1200.webp.
// Uso: npm run procesar-fotos                  (todas las de scripts/fotos-seleccion.json)
//      npm run procesar-fotos -- --solo ftor,bikini
//      npm run procesar-fotos -- --previa <carpeta>   (JPG de prueba con el antes/después; no toca img/platos/)
// Pasos, iguales para todas: orientación EXIF → giro/enderezado → recorte cuadrado (1:1, encaja en las
// fichas de 5:4 en móvil y 4:4,6 en ordenador con object-fit: cover) → corrección suave de color →
// WebP calidad 80 a 1200 y 600 px. sharp no copia metadatos (EXIF, GPS) si no se le pide.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { raiz } from "./cargar-carta.mjs";

const ORIGEN = path.join(raiz, "fotos-originales");
const DESTINO = path.join(raiz, "img/platos");
const TAMANOS = [1200, 600];
const MAX_KB = 200; // la de 1200 tiene que quedar por debajo

// Corrección única para todas las fotos (luz cálida de la cafetería): un poco menos de rojo y algo más
// de azul para neutralizar el tono amarillento, +4 % de luz y +6 % de contraste. Sin saturar ni filtros.
const COLOR = {
  balance: [0.97, 1.0, 1.05], // multiplicadores R, G, B
  brillo: 1.04,
  contraste: 1.06
};

const args = process.argv.slice(2);
const valor = (op) => { const i = args.indexOf(op); return i >= 0 ? args[i + 1] : null; };
const solo = valor("--solo")?.split(",");
const previa = valor("--previa");

const { fotos } = JSON.parse(fs.readFileSync(path.join(raiz, "scripts/fotos-seleccion.json"), "utf8"));

// Pasos intermedios en PNG para no recomprimir en JPEG.
const sinPerdida = (img) => img.png({ compressionLevel: 1 }).toBuffer();

async function recortar(f) {
  const src = path.join(ORIGEN, f.origen);
  if (!fs.existsSync(src)) throw new Error(`falta ${path.relative(raiz, src)}`);
  // 1) orientación EXIF y giro extra (solo cenitales)
  let buf = await sinPerdida(sharp(src).rotate().rotate(f.giro || 0));
  // 2) enderezar: gira y recorta el borde vacío que deja el giro
  if (f.enderezar) {
    const { width: w, height: h } = await sharp(buf).metadata();
    const a = Math.abs(f.enderezar) * Math.PI / 180;
    buf = await sinPerdida(sharp(buf).rotate(f.enderezar));
    const m = await sharp(buf).metadata();
    const iw = Math.floor(w * Math.cos(a) - h * Math.sin(a)), ih = Math.floor(h * Math.cos(a) - w * Math.sin(a));
    buf = await sinPerdida(sharp(buf).extract({ left: Math.floor((m.width - iw) / 2), top: Math.floor((m.height - ih) / 2), width: iw, height: ih }));
  }
  // 3) recorte cuadrado
  const { width: w, height: h } = await sharp(buf).metadata();
  const lado = Math.round(Math.min(w, h) * (f.lado ?? 1));
  const left = Math.min(Math.max(0, Math.round(w * f.cx - lado / 2)), w - lado);
  const top = Math.min(Math.max(0, Math.round(h * f.cy - lado / 2)), h - lado);
  return { buf, recorte: { left, top, width: lado, height: lado } };
}

const corregir = (img) => {
  const [r, g, b] = COLOR.balance;
  const c = COLOR.contraste;
  return img
    .recomb([[r, 0, 0], [0, g, 0], [0, 0, b]])
    .linear(c, -(c - 1) * 128)
    .modulate({ brightness: COLOR.brillo });
};

// Calidad 80 y se baja de 5 en 5 hasta 65 si la de 1200 pasa de MAX_KB. Si aún pasa (fotos con mucha veta
// de madera o ruido del móvil), plan B: filtro de mediana 3 px sobre la foto original (≈1 px a 1200, no se
// aprecia) y reducción con "mitchell", que realza menos el grano que "lanczos3".
async function webp(crear, ancho, destino) {
  const intentos = [80, 75, 70, 65].map((q) => ({ q })).concat([80, 75, 70].map((q) => ({ q, suave: true })));
  let out, i;
  for (i of intentos) {
    const img = i.suave ? crear().median(3).resize(ancho, ancho, { kernel: "mitchell" }) : crear().resize(ancho, ancho);
    out = await img.webp({ quality: i.q, effort: 6 }).toBuffer();
    if (ancho < 1200 || out.length < MAX_KB * 1024) break;
  }
  fs.writeFileSync(destino, out);
  const kb = Math.round(out.length / 1024);
  return `${ancho}px q${i.q}${i.suave ? " (plan B)" : ""} ${kb} KB${ancho >= 1200 && kb >= MAX_KB ? " ⚠ pasa de " + MAX_KB : ""}`;
}

const ids = Object.keys(fotos).filter((id) => !solo || solo.includes(id));
if (previa) fs.mkdirSync(path.resolve(previa), { recursive: true });
let errores = 0;
for (const id of ids) {
  try {
    const { buf, recorte } = await recortar(fotos[id]);
    if (previa) {
      const base = sharp(buf).extract(recorte);
      // antes (solo recorte) | después (recorte + color), 600 px cada una
      const antes = await base.clone().resize(600, 600).toBuffer();
      const despues = await corregir(base.clone()).resize(600, 600).toBuffer();
      await sharp({ create: { width: 1210, height: 600, channels: 3, background: "#ffffff" } })
        .composite([{ input: antes, left: 0, top: 0 }, { input: despues, left: 610, top: 0 }])
        .jpeg({ quality: 82 }).toFile(path.join(path.resolve(previa), id + ".jpg"));
      console.log(`✓ ${id} (previa)`);
      continue;
    }
    const res = [];
    for (const t of TAMANOS) res.push(await webp(() => corregir(sharp(buf).extract(recorte)), t, path.join(DESTINO, `${id}-${t}.webp`)));
    console.log(`✓ ${id}: ${res.join(" · ")}`);
  } catch (e) {
    errores++;
    console.error(`✗ ${id}: ${e.message}`);
  }
}
if (errores) process.exit(1);
