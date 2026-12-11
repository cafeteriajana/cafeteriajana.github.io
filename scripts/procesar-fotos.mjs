// Procesa las fotos de los platos: fotos-originales/ → img/platos/<id>-600.webp y <id>-1200.webp.
// Uso: npm run procesar-fotos                  (todas las de scripts/fotos-seleccion.json)
//      npm run procesar-fotos -- --solo ftor,bikini
//      npm run procesar-fotos -- --previa <carpeta>   (JPG de prueba con el antes/después; no toca img/platos/)
//      npm run procesar-fotos -- --estilo mezcla --destino <carpeta>
//      npm run procesar-fotos -- --estilo auto --destino <carpeta>
//           parte de fotos-originales/auto/<id>.jpg (scripts/fotos-auto.py: foto, encuadre y estilo ya decididos);
//           los productos "repetir" de auto/decisiones.json no se procesan y se quedan con su foto actual.
//           Procesa los productos de decisiones.json (también los que no están en fotos-seleccion.json).
//           parte de fotos-originales/estilo-mezcla/ (estilo de la mezcla ya aplicado por preparar-revision.py)
//           y escribe los WebP en <carpeta> en vez de img/platos/.
// Qué foto y qué recorte, por orden:
//   1. fotos-originales/seleccion.json (lo que elige Adam en la herramienta de revisión): foto, recorte {x, y, zoom}, estado.
//   2. fotos-originales/centrado-auto.json (centrado automático de preparar-revision.py) para la foto de fotos-seleccion.json.
//   3. scripts/fotos-seleccion.json (cx, cy, lado).
// Recorte: x, y = centro en fracción del ancho/alto de la foto ya orientada; zoom 1 = el cuadrado ocupa el lado corto.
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
const estilo = valor("--estilo");
if (estilo && !["mezcla", "auto"].includes(estilo)) throw new Error(`--estilo ${estilo}: solo existen "mezcla" y "auto"`);
const destino = valor("--destino") ? path.resolve(valor("--destino")) : DESTINO;

const leer = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);
const { fotos } = leer(path.join(raiz, "scripts/fotos-seleccion.json"));
const eleccion = leer(path.join(ORIGEN, "seleccion.json"))?.productos || {};
const auto = leer(path.join(ORIGEN, "centrado-auto.json")) || {};

const decisiones = estilo === "auto" ? leer(path.join(ORIGEN, "auto", "decisiones.json")) : null;
if (estilo === "auto" && !decisiones) throw new Error("falta fotos-originales/auto/decisiones.json (corre .venv/bin/python scripts/fotos-auto.py)");

// Foto, giro y recorte de un producto según el orden de arriba.
function plan(id) {
  if (decisiones) {
    const d = decisiones[id];
    if (!d) throw new Error("no está en fotos-originales/auto/decisiones.json");
    // Bebidas con fondo transparente: auto/<id>.png (RGBA; la WebP sale con alfa). Si no, auto/<id>.jpg.
    const png = path.join("auto", id + ".png");
    return { origen: d.foto, archivo: fs.existsSync(path.join(ORIGEN, png)) ? png : path.join("auto", id + ".jpg"), recorte: { x: 0.5, y: 0.5, zoom: 1 }, giro: 0, enderezar: 0,
      fuente: "automático", estado: d.estado === "repetir" ? "repetir" : "", nota: d.motivo || "" };
  }
  const f = fotos[id] || {};
  const e = eleccion[id];
  const origen = e ? e.foto : f.origen;
  const propia = origen === f.origen; // giro y enderezado de fotos-seleccion.json solo valen para su foto
  const a = auto[origen];
  const recorte = e ? e.recorte : a ? { x: a.x, y: a.y, zoom: a.zoom } : { x: f.cx, y: f.cy, zoom: 1 / (f.lado ?? 1) };
  return {
    origen, recorte,
    giro: a?.giro ?? (propia ? f.giro || 0 : 0),
    enderezar: propia ? f.enderezar : 0,
    fuente: e ? "revisión" : a ? "centrado automático" : "fotos-seleccion.json",
    estado: e?.estado || "", nota: e?.nota || ""
  };
}

// Pasos intermedios en PNG para no recomprimir en JPEG.
const sinPerdida = (img) => img.png({ compressionLevel: 1 }).toBuffer();

async function recortar(f) {
  // Con --estilo mezcla la foto ya viene orientada y girada (preparar-revision.py).
  // Las ampliadas (mesa ampliada con LaMa) solo valen con --estilo mezcla: en D la mesa inventada se sustituye.
  if (f.origen.includes(".ampliada.") && !estilo) throw new Error(`${f.origen} es una foto con la mesa ampliada por IA: solo se usa con --estilo mezcla`);
  const src = f.archivo ? path.join(ORIGEN, f.archivo) : estilo ? path.join(ORIGEN, "estilo-mezcla", f.origen) : path.join(ORIGEN, f.origen);
  if (!fs.existsSync(src)) throw new Error(`falta ${path.relative(raiz, src)}${estilo ? " (corre .venv/bin/python scripts/preparar-revision.py)" : ""}`);
  // 1) orientación EXIF y giro extra (solo cenitales)
  let buf = await sinPerdida(estilo ? sharp(src) : sharp(src).rotate().rotate(f.giro || 0));
  // 2) enderezar: gira y recorta el borde vacío que deja el giro
  if (f.enderezar && !estilo) {
    const { width: w, height: h } = await sharp(buf).metadata();
    const a = Math.abs(f.enderezar) * Math.PI / 180;
    buf = await sinPerdida(sharp(buf).rotate(f.enderezar));
    const m = await sharp(buf).metadata();
    const iw = Math.floor(w * Math.cos(a) - h * Math.sin(a)), ih = Math.floor(h * Math.cos(a) - w * Math.sin(a));
    buf = await sinPerdida(sharp(buf).extract({ left: Math.floor((m.width - iw) / 2), top: Math.floor((m.height - ih) / 2), width: iw, height: ih }));
  }
  // 3) recorte cuadrado (con --estilo auto, la foto ya viene encuadrada por fotos-v1.py: entera, 5:4)
  const { width: w, height: h } = await sharp(buf).metadata();
  if (estilo === "auto") return { buf, recorte: { left: 0, top: 0, width: w, height: h } };
  const { x, y, zoom } = f.recorte;
  const lado = Math.min(Math.round(Math.min(w, h) / Math.max(1, zoom)), w, h);
  const left = Math.min(Math.max(0, Math.round(w * x - lado / 2)), w - lado);
  const top = Math.min(Math.max(0, Math.round(h * y - lado / 2)), h - lado);
  if (lado < 1200) console.warn(`  aviso: ${f.origen} recortada a ${lado} px (menos de 1200): se verá algo blanda`);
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
async function webp(crear, ancho, destino, aspecto = 1) {
  const alto = Math.round(ancho * aspecto);
  const intentos = [80, 75, 70, 65].map((q) => ({ q })).concat([80, 75, 70].map((q) => ({ q, suave: true })));
  let out, i;
  for (i of intentos) {
    const img = i.suave ? crear().median(3).resize(ancho, alto, { kernel: "mitchell" }) : crear().resize(ancho, alto);
    out = await img.webp({ quality: i.q, effort: 6 }).toBuffer();
    if (ancho < 1200 || out.length < MAX_KB * 1024) break;
  }
  fs.writeFileSync(destino, out);
  const kb = Math.round(out.length / 1024);
  return `${ancho}px q${i.q}${i.suave ? " (plan B)" : ""} ${kb} KB${ancho >= 1200 && kb >= MAX_KB ? " ⚠ pasa de " + MAX_KB : ""}`;
}

// Con --estilo auto, los productos de auto/decisiones.json (fotos-auto.py o fotos-v1.py); si no, los de la selección.
const ids = (decisiones ? Object.keys(decisiones) : [...new Set([...Object.keys(fotos), ...Object.keys(eleccion)])])
  .filter((id) => !solo || solo.includes(id));
if (previa) fs.mkdirSync(path.resolve(previa), { recursive: true });
fs.mkdirSync(destino, { recursive: true });
const repetir = [];
let errores = 0;
for (const id of ids) {
  try {
    const p = plan(id);
    if (p.estado === "repetir") repetir.push(`${id}${p.nota ? ": " + p.nota : ""}`);
    if (p.estado === "repetir" && decisiones) { console.log(`· ${id}: repetir, se queda la foto actual`); continue; }
    const { buf, recorte } = await recortar(p);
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
    const color = estilo ? (img) => img : corregir; // el estilo de la mezcla ya lleva su color
    for (const t of TAMANOS) res.push(await webp(() => color(sharp(buf).extract(recorte)), t, path.join(destino, `${id}-${t}.webp`), recorte.height / recorte.width));
    console.log(`✓ ${id} (${p.origen}, ${p.fuente}${p.estado ? ", " + p.estado : ""}): ${res.join(" · ")}`);
  } catch (e) {
    errores++;
    console.error(`✗ ${id}: ${e.message}`);
  }
}
if (repetir.length) console.log(`\nMarcadas "Repetir foto" (${repetir.length}; se usa la foto actual hasta que haya otra):\n  ` + repetir.join("\n  "));
if (errores) process.exit(1);
