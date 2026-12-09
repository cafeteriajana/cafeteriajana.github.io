// Carta de prueba con las fotos de la revisión: copia la carta en capturas/estilos/carta-prueba/ (no se sube),
// procesa las fotos con el estilo de la mezcla y la elección de fotos-originales/seleccion.json
// (procesar-fotos.mjs --estilo mezcla) y marca esos platos con webp: true SOLO en la copia. La carta real no se toca.
// Uso: npm run carta-prueba   →   npm run servir -- --estilos   →   /estilos/carta-prueba/
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { raiz, INTERNAS, cargar } from "./cargar-carta.mjs";

const SALIDA = path.join(raiz, "capturas", "estilos", "carta-prueba");
fs.rmSync(SALIDA, { recursive: true, force: true });
for (const d of ["css", "js", "data", "img"]) fs.cpSync(path.join(raiz, d), path.join(SALIDA, d), { recursive: true });
for (const f of fs.readdirSync(raiz)) if (f.endsWith(".html") && !INTERNAS.includes(f)) fs.copyFileSync(path.join(raiz, f), path.join(SALIDA, f));

const destino = path.join(SALIDA, "img", "platos");
const r = spawnSync(process.execPath, [path.join(raiz, "scripts", "procesar-fotos.mjs"), "--estilo", "mezcla", "--destino", destino], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);

const enCarta = new Set(cargar().CARTA.secciones.flatMap((s) => s.platos.map((p) => p.id)));
const hechas = [...new Set(fs.readdirSync(destino).filter((f) => f.endsWith("-1200.webp")).map((f) => f.replace(/-1200\.webp$/, "")))].filter((id) => enCarta.has(id));
fs.appendFileSync(path.join(SALIDA, "data", "carta.js"), `
/* Solo en la carta de prueba (capturas/estilos/carta-prueba/): fotos de la revisión con el estilo de la mezcla. */
(function () {
  var conFoto = ${JSON.stringify(hechas)};
  CARTA.secciones.forEach(function (s) { s.platos.forEach(function (p) { if (conFoto.indexOf(p.id) >= 0) p.webp = true; }); });
})();
`);
console.log(`\n✓ Carta de prueba en ${path.relative(raiz, SALIDA)}/ con ${hechas.length} fotos. Verla: npm run servir -- --estilos → /estilos/carta-prueba/`);
