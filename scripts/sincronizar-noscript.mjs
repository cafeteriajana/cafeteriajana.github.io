// Reescribe el bloque <noscript> de cada HTML con los datos de data/carta.js.
// Uso: npm run noscript   (check.sh falla si algún bloque está desfasado)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cargar, raiz, INTERNAS } from "./cargar-carta.mjs";

const INICIO = "<!-- noscript:inicio -->";
const FIN = "<!-- noscript:fin -->";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function bloqueNoscript(CARTA) {
  const tel = String(CARTA.local.telefono || "").trim();
  const lineas = ["<p>Activa JavaScript per veure la carta. · Activa JavaScript para ver la carta. · Turn on JavaScript to see the menu.</p>"];
  if (tel) lineas.push(`<p>Si lo prefieres, llámanos / truca\u0027ns / call us: <a href="tel:${esc(tel.replace(/[^\d+]/g, ""))}">${esc(tel)}</a></p>`);
  return `<noscript>${lineas.join("")}</noscript>`;
}

export function extraerNoscript(html) {
  const i = html.indexOf(INICIO), f = html.indexOf(FIN);
  if (i < 0 || f < i) return null;
  return html.slice(i + INICIO.length, f).trim();
}

function paginas() {
  return fs.readdirSync(raiz).filter((f) => f.endsWith(".html") && !INTERNAS.includes(f)).map((f) => path.join(raiz, f));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { CARTA } = cargar();
  const bloque = bloqueNoscript(CARTA);
  let cambiados = 0;
  for (const f of paginas()) {
    const html = fs.readFileSync(f, "utf8");
    const i = html.indexOf(INICIO), fin = html.indexOf(FIN);
    if (i < 0 || fin < i) { console.error(`${path.basename(f)}: sin marcadores noscript, no se toca`); process.exitCode = 1; continue; }
    const nuevo = html.slice(0, i + INICIO.length) + "\n  " + bloque + "\n  " + html.slice(fin);
    if (nuevo !== html) { fs.writeFileSync(f, nuevo); cambiados++; }
  }
  console.log(`noscript: ${cambiados} página(s) actualizada(s).`);
}
