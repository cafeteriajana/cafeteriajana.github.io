// Carga data/carta.js (y js/iconos.js) en un contexto aislado, igual que el navegador.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

// Herramientas internas en la raíz: no son páginas de la carta. Los scripts no las
// validan como página, no les tocan el <noscript> ni las capturan, y la carta no las enlaza.
export const INTERNAS = ["fotos.html", "revision-alergenos.html"];

export const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function cargar({ iconos = false } = {}) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  const archivos = ["data/carta.js", "data/textos.js"].concat(iconos ? ["js/iconos.js"] : []);
  for (const a of archivos) {
    vm.runInContext(fs.readFileSync(path.join(raiz, a), "utf8"), ctx, { filename: a });
  }
  return ctx.window;
}
