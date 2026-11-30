// Carga data/carta.js (y js/iconos.js) en un contexto aislado, igual que el navegador.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

export const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function cargar({ iconos = false } = {}) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  const archivos = ["data/carta.js"].concat(iconos ? ["js/iconos.js"] : []);
  for (const a of archivos) {
    vm.runInContext(fs.readFileSync(path.join(raiz, a), "utf8"), ctx, { filename: a });
  }
  return ctx.window;
}
