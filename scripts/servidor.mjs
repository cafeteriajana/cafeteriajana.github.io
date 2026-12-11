// Servidor estático mínimo en la raíz (/), como GitHub Pages en https://cafeteriajana.github.io/. Lo usan capturas.mjs y servir.mjs.
// No sirve carpetas privadas o de trabajo (fotos originales, node_modules, .git, capturas, .claude).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { raiz } from "./cargar-carta.mjs";

const TIPOS = { ".png": "image/png", ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const PRIVADAS = ["fotos-originales", "node_modules", ".git", "capturas", ".claude"];

// Revisión de fotos: valida lo que manda la herramienta y lo reescribe limpio (solo estos campos), o null si no vale.
function validarSeleccion(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { return null; }
  if (!d || typeof d.productos !== "object" || Array.isArray(d.productos)) return null;
  const num = (n, min, max) => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  const productos = {};
  for (const [id, p] of Object.entries(d.productos)) {
    if (!/^[a-z0-9-]{1,60}$/.test(id) || !p || typeof p.foto !== "string" || !/^[\w.-]{1,120}\.jpg$/.test(p.foto)) return null;
    const carpeta = p.foto.includes(".ampliada.") ? path.join("fotos-originales", "ampliadas") : "fotos-originales";
    if (!fs.existsSync(path.join(raiz, carpeta, p.foto))) return null;
    const r = p.recorte;
    if (!r || !num(r.x, 0, 1) || !num(r.y, 0, 1) || !num(r.zoom, 1, 3)) return null;
    if (!["", "ok", "repetir"].includes(p.estado) || typeof p.nota !== "string" || p.nota.length > 2000) return null;
    productos[id] = { foto: p.foto, recorte: { x: r.x, y: r.y, zoom: r.zoom }, estado: p.estado, nota: p.nota };
  }
  return { _ayuda: typeof d._ayuda === "string" ? d._ayuda.slice(0, 600) : "", guardado: new Date().toISOString(), productos };
}

// estilos: true → sirve también capturas/estilos/ en /estilos/ (pruebas de estilo de foto y revisión de fotos) y
// acepta POST /estilos/guardar-seleccion, que escribe solo archivoSeleccion (por defecto fotos-originales/seleccion.json;
// la copia anterior queda en seleccion.anterior.json).
export function crearServidor({ estilos = false, archivoSeleccion = path.join(raiz, "fotos-originales", "seleccion.json") } = {}) {
  const dirEstilos = path.join(raiz, "capturas", "estilos");
  return http.createServer((req, res) => {
    let url;
    try { url = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { res.writeHead(400); return res.end(); }
    if (estilos && req.method === "POST" && url === "/estilos/guardar-seleccion") {
      let texto = "";
      req.setEncoding("utf8");
      req.on("data", (c) => { texto += c; if (texto.length > 256 * 1024) { res.writeHead(413); res.end(); req.destroy(); } });
      req.on("end", () => {
        if (res.writableEnded) return;
        const d = validarSeleccion(texto);
        if (!d) { res.writeHead(400); return res.end(); }
        if (fs.existsSync(archivoSeleccion)) fs.copyFileSync(archivoSeleccion, archivoSeleccion.replace(/\.json$/, ".anterior.json"));
        fs.writeFileSync(archivoSeleccion, JSON.stringify(d, null, 2) + "\n");
        console.log(`Revisión guardada: ${path.relative(raiz, archivoSeleccion)} (${Object.keys(d.productos).length} productos)`);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ productos: Object.keys(d.productos).length }));
      });
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
    if (estilos && (url === "/estilos" || url.startsWith("/estilos/"))) {
      const f = path.join(dirEstilos, url.slice("/estilos/".length).replace(/(^|\/)$/, "$1index.html"));
      if (!f.startsWith(dirEstilos + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" });
      return fs.createReadStream(f).pipe(res);
    }
    // Enlaces viejos de la prueba local (/jana-carta/...): a la raíz.
    if (url === "/jana-carta" || url.startsWith("/jana-carta/")) { res.writeHead(301, { location: url.slice("/jana-carta".length) || "/" }); return res.end(); }
    const relativa = url.slice(1) || "index.html";
    const f = path.join(raiz, relativa);
    const primera = path.relative(raiz, f).split(path.sep)[0];
    // Con separador: /../jana-carta-x/ no debe llegar a una carpeta hermana.
    if (!f.startsWith(raiz + path.sep) || PRIVADAS.includes(primera) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" });
    fs.createReadStream(f).pipe(res);
  });
}
