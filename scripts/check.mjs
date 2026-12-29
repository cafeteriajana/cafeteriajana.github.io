// Validación de la carta. Uso: sh scripts/check.sh   (o node scripts/check.mjs --fotos)
// Errores → exit 1. Avisos (precios pendientes, alérgenos a revisar, fotos que faltan) no fallan.
import fs from "node:fs";
import path from "node:path";
import { cargar, raiz, INTERNAS } from "./cargar-carta.mjs";
import { bloqueNoscript, extraerNoscript } from "./sincronizar-noscript.mjs";
import { bloqueEntrada, extraerEntrada } from "./sincronizar-entrada.mjs";

const errores = [];
const avisos = [];
const rel = (f) => path.relative(raiz, f);
// Textos en tres idiomas (data/carta.js: t(ca, es, en)): una cadena normal vale para los tres; un objeto debe traer los tres.
const IDIOMAS = ["ca", "es", "en"];
const textos = (v) => (v && typeof v === "object" && !Array.isArray(v) ? IDIOMAS.map((l) => v[l]) : [v]);
const completo = (v) => textos(v).every((x) => typeof x === "string" && x.trim());
const es = (v) => (v && typeof v === "object" ? v.es : v);
const existe = (r) => fs.existsSync(path.join(raiz, r));

function listar(dir, ext) {
  const out = [];
  for (const e of fs.readdirSync(path.join(raiz, dir), { withFileTypes: true })) {
    if (["node_modules", ".git", "capturas", ".claude", ".venv", ".venv-iopaint", "fotos-originales"].includes(e.name)) continue;
    const r = path.join(dir, e.name);
    if (r === path.join("scripts", "revision")) continue; // herramienta interna de revisión de fotos: no es página de la carta ni se publica
    if (e.isDirectory()) out.push(...listar(r, ext));
    else if (ext.includes(path.extname(e.name))) out.push(path.join(raiz, r));
  }
  return out;
}

// Fotos esperadas: platos + local.
function fotosEsperadas(CARTA) {
  const fotos = [];
  // Todo plato acabará con img/platos/<id>-600.webp y <id>-1200.webp; mientras no la tenga (sin webp: true) sale
  // como tarjeta de texto y aquí cuenta como foto pendiente.
  for (const s of CARTA.secciones) for (const p of s.platos) fotos.push(`img/platos/${p.id}-600.webp`, `img/platos/${p.id}-1200.webp`);
  for (const f of CARTA.local.fotos || []) fotos.push(`img/local/${f}.jpg`);
  return fotos;
}

// (a) carta.js e iconos.js cargan y definen lo esperado.
let win;
try {
  win = cargar({ iconos: true });
} catch (e) {
  console.error(`✗ data/carta.js o js/iconos.js no cargan: ${e.message}`);
  process.exit(1);
}
const { CARTA, ICONOS } = win;
if (!CARTA || !Array.isArray(CARTA.secciones) || !Array.isArray(CARTA.alergenos)) {
  console.error("✗ data/carta.js no define window.CARTA con secciones y alergenos");
  process.exit(1);
}

if (process.argv.includes("--fotos")) {
  const faltan = fotosEsperadas(CARTA).filter((f) => !existe(f));
  console.log(faltan.length ? `Faltan ${faltan.length} foto(s):\n` + faltan.map((f) => "  " + f).join("\n") : "No falta ninguna foto.");
  process.exit(0);
}

// Textos de la interfaz: los tres idiomas con las mismas claves (y del mismo tipo: texto o función).
const TEXTOS = win.TEXTOS;
if (!TEXTOS) errores.push("data/textos.js no define window.TEXTOS");
else {
  const claves = (o, pre = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? claves(v, pre + k + ".") : [pre + k + ":" + typeof v]));
  const base = new Set(claves(TEXTOS.ca));
  for (const l of IDIOMAS) {
    if (!TEXTOS[l]) { errores.push(`data/textos.js: falta el idioma ${l}`); continue; }
    const c = new Set(claves(TEXTOS[l]));
    for (const k of base) if (!c.has(k)) errores.push(`data/textos.js: ${l} no tiene «${k}»`);
    for (const k of c) if (!base.has(k)) errores.push(`data/textos.js: ${l} tiene «${k}», que no está en ca`);
  }
}
if (JSON.stringify(CARTA.config.idiomas) !== JSON.stringify(IDIOMAS)) errores.push(`config.idiomas debe ser ${JSON.stringify(IDIOMAS)} (catalán primero)`);

// (c) datos de platos y alérgenos.
const idsAlergeno = new Set();
for (const a of CARTA.alergenos) {
  if (!a.id || !completo(a.nombre)) errores.push(`alérgeno sin id o nombre: ${JSON.stringify(a)}`);
  if (idsAlergeno.has(a.id)) errores.push(`alérgeno repetido: ${a.id}`);
  idsAlergeno.add(a.id);
  if (ICONOS && !ICONOS.existe(a.id)) errores.push(`alérgeno "${a.id}" sin icono en js/iconos.js`);
}
if (CARTA.alergenos.length !== 14) avisos.push(`hay ${CARTA.alergenos.length} alérgenos (la normativa UE tiene 14)`);

const idsPlato = new Set();
const idsSeccion = new Set();
const pendientes = [];
const revisar = [];
const sinConfirmar = [];
for (const s of CARTA.secciones) {
  if (!s.id || !s.pagina || !completo(s.titulo) || !completo(s.nav) || !completo(s.meta) || (s.cursiva !== "" && !completo(s.cursiva))) errores.push(`sección sin id, pagina o titulo: ${s.id || JSON.stringify(s).slice(0, 60)}`);
  if (idsSeccion.has(s.id)) errores.push(`sección repetida: ${s.id}`);
  idsSeccion.add(s.id);
  if (!Array.isArray(s.platos) || !s.platos.length) { errores.push(`sección "${s.id}" sin platos`); continue; }
  // Bloques (Bebidas): cada plato en un bloque existente y ningún bloque vacío.
  if (s.bloques !== undefined) {
    const ids = new Set((s.bloques || []).map((b) => b.id));
    for (const b of s.bloques || []) {
      if (!b.id || !completo(b.titulo) || !completo(b.cursiva)) errores.push(`sección "${s.id}": bloque sin id o titulo`);
      if (!s.platos.some((p) => p.bloque === b.id)) errores.push(`sección "${s.id}": bloque "${b.id}" sin platos`);
    }
    for (const p of s.platos) if (!ids.has(p.bloque)) errores.push(`plato "${p.id}" (${s.id}): bloque "${p.bloque}" no existe en la sección`);
  }
  for (const p of s.platos) {
    const donde = `plato "${p.id || es(p.nombre) || "?"}" (${s.id})`;
    if (!p.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id)) errores.push(`${donde}: id vacío o no está en minúsculas-con-guiones`);
    if (idsPlato.has(p.id)) errores.push(`${donde}: id repetido`);
    idsPlato.add(p.id);
    if (!completo(p.nombre)) errores.push(`${donde}: falta nombre (o falta algún idioma)`);
    for (const campo of ["explica", "descripcion", "bebida", "opcionesTitulo"]) if (p[campo] !== undefined && !completo(p[campo])) errores.push(`${donde}: ${campo} vacío o sin los tres idiomas`);
    for (const x of p.incluye || []) if (!completo(x)) errores.push(`${donde}: un texto de incluye vacío o sin los tres idiomas`);
    const esPrecio = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;
    // precio: null = aún sin precio (la web dice "Consultar"); nunca se inventa uno.
    if (p.precio !== null && !esPrecio(p.precio)) errores.push(`${donde}: precio no es un número ni null (${JSON.stringify(p.precio)})`);
    // variantes: un producto con varios tipos y su precio (el plato lleva precio: null).
    if (p.variantes !== undefined) {
      if (!Array.isArray(p.variantes) || p.variantes.length < 2 || p.variantes.some((v) => !completo(v.nombre) || !esPrecio(v.precio) || (v.detalle !== undefined && !completo(v.detalle)))) errores.push(`${donde}: variantes debe ser una lista de al menos 2 con nombre (3 idiomas) y precio`);
      if (p.precio !== null) errores.push(`${donde}: con variantes el precio del plato va en null`);
    } else if (p.precio === null) avisos.push(`${donde}: sin precio (se muestra "Consultar")`);
    if (!Array.isArray(p.alergenos)) errores.push(`${donde}: alergenos debe ser una lista (aunque esté vacía)`);
    else for (const a of p.alergenos) if (!idsAlergeno.has(a)) errores.push(`${donde}: alérgeno desconocido "${a}"`);
    if (p.incluye !== undefined && !Array.isArray(p.incluye)) errores.push(`${donde}: incluye debe ser una lista`);
    if (p.opciones !== undefined && (!Array.isArray(p.opciones) || p.opciones.length < 2 || p.opciones.some((o) => !completo(o && o.nombre !== undefined ? o.nombre : o) || (o && o.total !== undefined && !esPrecio(o.total)))))
      errores.push(`${donde}: opciones debe ser una lista de al menos 2 textos`);
    if (p.grupos !== undefined && (!Array.isArray(p.grupos) || !p.grupos.length || p.grupos.some((g) => !g.opcionesTitulo || !completo(g.opcionesTitulo) || !Array.isArray(g.opciones) || g.opciones.length < 2 || g.opciones.some((o) => !completo(o && o.nombre !== undefined ? o.nombre : o)))))
      errores.push(`${donde}: cada grupo necesita opcionesTitulo y al menos 2 textos en los tres idiomas`);
    if (p.opcionesTitulo !== undefined && p.opciones === undefined) errores.push(`${donde}: opcionesTitulo sin opciones`);
    if (p.webp && (!completo(p.alt) || textos(p.alt).some((x) => x.trim().length < 10))) errores.push(`${donde}: con webp: true necesita un alt descriptivo`);
    if (p.pendiente) pendientes.push(p.id);
    if (p.revisar) revisar.push(p.id);
    // Tipos, rellenos y sabores: sus alérgenos propios también tienen que ser ids válidos.
    for (const o of [...(p.variantes || []), ...(p.opciones || []), ...(p.grupos || []).flatMap((g) => g.opciones || [])])
      for (const a of (o && o.alergenos) || []) if (!idsAlergeno.has(a)) errores.push(`${donde}: alérgeno desconocido "${a}"`);
    if (p.alergenosPendientes !== undefined) errores.push(`${donde}: alergenosPendientes ya no se usa`);
    if (Array.isArray(p.alergenos) && !p.alergenos.length) sinConfirmar.push(p.id);
  }
}
const h = CARTA.local && CARTA.local.horario;
if (h) for (const [dia, tramos] of Object.entries(h)) {
  if (!["lun", "mar", "mie", "jue", "vie", "sab", "dom"].includes(dia)) errores.push(`horario: día desconocido "${dia}"`);
  if (!Array.isArray(tramos) || tramos.some((t) => !Array.isArray(t) || t.length !== 2 || t.some((x) => !/^\d{2}:\d{2}$/.test(x)))) {
    errores.push(`horario.${dia}: debe ser [] o [["08:00","13:00"], ...]`);
  }
}

// (b) enlaces internos y (d) rutas absolutas.
const htmls = listar(".", [".html"]).filter((f) => !INTERNAS.includes(rel(f)));
const paginasHtml = new Set(htmls.map(rel));
for (const s of CARTA.secciones) if (!paginasHtml.has(s.pagina)) errores.push(`sección "${s.id}": la página ${s.pagina} no existe`);
for (const s of CARTA.secciones) {
  const f = path.join(raiz, s.pagina);
  if (fs.existsSync(f) && !fs.readFileSync(f, "utf8").includes(`data-page="${s.id}"`)) errores.push(`${s.pagina}: falta data-page="${s.id}"`);
}

const externo = (u) => /^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(u) || u.startsWith("//");
for (const f of htmls) {
  const txt = fs.readFileSync(f, "utf8");
  for (const m of txt.matchAll(/\b(?:href|src)\s*=\s*["']([^"']*)["']/g)) {
    const u = m[1];
    if (u.startsWith("/") && !u.startsWith("//")) { errores.push(`${rel(f)}: ruta absoluta "${u}" (usa rutas relativas)`); continue; }
    if (externo(u) || !u) continue;
    const destino = path.join(path.dirname(rel(f)), u.split(/[?#]/)[0]);
    if (!existe(destino)) errores.push(`${rel(f)}: enlace roto "${u}"`);
  }
  for (const sc of ["data/carta.js", "data/textos.js", "data/fotos.js", "js/iconos.js", "js/app.js"]) if (!txt.includes(`src="${sc}"`)) errores.push(`${rel(f)}: falta <script src="${sc}">`);
  if (!/<body[^>]*\bdata-page="[a-z]+"/.test(txt)) errores.push(`${rel(f)}: falta <body data-page="...">`);
  if (!/<html[^>]*\blang="ca"/.test(txt)) errores.push(`${rel(f)}: falta lang="ca" (idioma por defecto; app.js lo cambia)`);
  // noscript sincronizado con los datos.
  const actual = extraerNoscript(txt);
  if (actual === null) errores.push(`${rel(f)}: faltan los marcadores <!-- noscript:inicio --> / <!-- noscript:fin -->`);
  else if (actual !== bloqueNoscript(CARTA)) errores.push(`${rel(f)}: <noscript> desfasado con data/carta.js (ejecuta npm run noscript)`);
}

// Pantalla de carga de la portada: el bloque de index.html sale del logo vectorial (npm run entrada).
{
  const idx = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
  let esperado = null;
  try { esperado = bloqueEntrada(); } catch (e) { errores.push(`pantalla de carga: ${e.message}`); }
  if (esperado && extraerEntrada(idx) !== esperado) errores.push("index.html: pantalla de carga desfasada con img/logo-jana.svg (ejecuta npm run entrada)");
}

// Herramientas internas: con noindex y sin enlaces desde la carta.
for (const h of INTERNAS) {
  if (!existe(h)) continue;
  if (!/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(fs.readFileSync(path.join(raiz, h), "utf8"))) errores.push(`${h}: herramienta interna sin <meta name="robots" content="noindex">`);
  for (const f of [...htmls, ...listar("js", [".js"]), ...listar("data", [".js"])]) {
    if (fs.readFileSync(f, "utf8").includes(h)) errores.push(`${rel(f)}: enlaza a ${h}, que es interna`);
  }
}

// Enlaces generados por app.js: href="x.html" literales en JS.
for (const f of [...listar("js", [".js"]), ...listar("data", [".js"])]) {
  const txt = fs.readFileSync(f, "utf8");
  for (const m of txt.matchAll(/["']([a-z0-9-]+\.html)(?:#[a-z-]+)?["']/g)) {
    if (!existe(m[1])) errores.push(`${rel(f)}: enlace a ${m[1]}, que no existe`);
  }
  for (const m of txt.matchAll(/["'](\/(?:img|css|js|data)\/[^"']*)["']/g)) errores.push(`${rel(f)}: ruta absoluta "${m[1]}"`);
}
for (const f of listar("css", [".css"])) {
  const txt = fs.readFileSync(f, "utf8");
  for (const m of txt.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    if (m[1].startsWith("/") && !m[1].startsWith("//")) errores.push(`${rel(f)}: url() absoluta "${m[1]}"`);
  }
  // Colores fuera de :root (todos los bloques :root, también los de @media)
  const sinRoot = txt.replace(/:root\s*\{[^}]*\}/g, "");
  for (const m of sinRoot.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g)) errores.push(`${rel(f)}: color "${m[0]}" fuera de las variables de :root`);
}

if (!existe(".nojekyll")) errores.push("falta .nojekyll en la raíz");
if (!existe("img/qr.svg")) avisos.push("falta img/qr.svg (ejecuta npm run qr)");
if (String(CARTA.config.url).includes("TU_USUARIO")) avisos.push("config.url aún lleva TU_USUARIO: cambia el usuario y ejecuta npm run qr antes de imprimir el QR");
if (pendientes.length) avisos.push(`${pendientes.length} precio(s) pendiente(s): ${pendientes.join(", ")}`);
if (sinConfirmar.length) avisos.push(`${sinConfirmar.length} plato(s) sin ningún alérgeno seguro (solo la nota de trazas): ${sinConfirmar.join(", ")}`);
if (revisar.length) avisos.push(`${revisar.length} plato(s) con alérgenos por revisar: ${revisar.join(", ")}`);
const faltan = fotosEsperadas(CARTA).filter((f) => !existe(f));
if (faltan.length) avisos.push(`${faltan.length} foto(s) pendiente(s) (sh scripts/fotos-pendientes.sh para la lista)`);

for (const a of avisos) console.log(`  aviso: ${a}`);
if (errores.length) {
  for (const e of errores) console.error(`✗ ${e}`);
  console.error(`\ncheck: ${errores.length} error(es).`);
  process.exit(1);
}
console.log(`✓ check OK · ${CARTA.secciones.length} secciones, ${idsPlato.size} platos, ${htmls.length} páginas`);
