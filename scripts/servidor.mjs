// Servidor estático mínimo bajo /jana-carta/, como GitHub Pages. Lo usan capturas.mjs y servir.mjs.
// No sirve carpetas privadas o de trabajo (fotos originales, node_modules, .git, capturas, .claude).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { raiz } from "./cargar-carta.mjs";

const TIPOS = { ".png": "image/png", ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const PRIVADAS = ["fotos-originales", "node_modules", ".git", "capturas", ".claude"];

// estilos: true → sirve también capturas/estilos/ en /estilos/ (página de la prueba de estilos de foto).
export function crearServidor({ estilos = false } = {}) {
  const dirEstilos = path.join(raiz, "capturas", "estilos");
  return http.createServer((req, res) => {
    let url;
    try { url = decodeURIComponent(req.url.split(/[?#]/)[0]); } catch { res.writeHead(400); return res.end(); }
    if (estilos && (url === "/estilos" || url.startsWith("/estilos/"))) {
      const f = path.join(dirEstilos, url.slice("/estilos/".length).replace(/(^|\/)$/, "$1index.html"));
      if (!f.startsWith(dirEstilos + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" });
      return fs.createReadStream(f).pipe(res);
    }
    if (url === "/" || url === "/jana-carta") { res.writeHead(302, { location: "/jana-carta/" }); return res.end(); }
    if (!url.startsWith("/jana-carta/")) { res.writeHead(404); return res.end(); }
    const relativa = url.slice("/jana-carta/".length) || "index.html";
    const f = path.join(raiz, relativa);
    const primera = path.relative(raiz, f).split(path.sep)[0];
    // Con separador: /jana-carta/../jana-carta-x/ no debe llegar a una carpeta hermana.
    if (!f.startsWith(raiz + path.sep) || PRIVADAS.includes(primera) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(res);
  });
}
