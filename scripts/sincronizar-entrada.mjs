// Pantalla de carga de la portada: genera el bloque entre <!-- entrada:inicio --> y <!-- entrada:fin --> de index.html
// a partir del vector del logo (img/logo-jana.svg). Uso: npm run entrada   (check.sh falla si el bloque está desfasado).
//
// Efecto: el logo negro sobre el crema de la carta, centrado; el crema es un rectángulo enorme con un AGUJERO exacto
// en el hueco de una «a» del logo, y la cámara «entra» por ese hueco (zoom exponencial hacia la cámara) hasta que el
// hueco llena la pantalla y se ve la carta. Es un vector (no una imagen escalada): los bordes salen nítidos a cualquier zoom.
// Reglas: solo en la portada y siempre al cargarla (también al recargar), no al volver a ella desde otra página de la carta;
// tocar (o una tecla) la salta; sin animación con prefers-reduced-motion o ahorro de datos; si algo falla, o a los 4,2 s,
// se quita sola (nunca atasca);
// no bloquea la carga (el script es pequeño y la carta se pinta debajo mientras tanto).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { raiz } from "./cargar-carta.mjs";

const INICIO = "<!-- entrada:inicio -->";
const FIN = "<!-- entrada:fin -->";

function subtrazados(d) {
  return d.split(/(?=M)/).map((x) => x.trim()).filter(Boolean).map((sp) => {
    const n = (sp.match(/-?\d+\.?\d*/g) || []).map(Number);
    const pts = [];
    for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
    let a = 0;
    pts.forEach(([x1, y1], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; });
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { d: sp, pts, area: a / 2, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
}
const dentro = (pts, x, y) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const distSeg = (x, y, [x1, y1], [x2, y2]) => {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0;
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
};

export function bloqueEntrada() {
  const svg = fs.readFileSync(path.join(raiz, "img/logo-jana.svg"), "utf8");
  const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const d = svg.match(/ d="([^"]+)"/)[1];
  const [W, H] = [Number(vb[1]), Number(vb[2])];
  const subs = subtrazados(d);
  // Huecos de las letras: subtrazados de signo contrario al contorno mayor y con letra alrededor. Se entra por el
  // hueco más cercano al centro del logo (que no sea de los adornos pequeños: > 2000 u²).
  const signo = Math.sign(subs.slice().sort((a, b) => Math.abs(b.area) - Math.abs(a.area))[0].area);
  const huecos = subs.filter((s) => Math.sign(s.area) === -signo && Math.abs(s.area) > 2000);
  if (!huecos.length) throw new Error("img/logo-jana.svg: no encuentro ningún hueco de letra para la pantalla de carga");
  huecos.sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - W / 2, (a.y0 + a.y1) / 2 - H / 2) - Math.hypot((b.x0 + b.x1) / 2 - W / 2, (b.y0 + b.y1) / 2 - H / 2));
  const h = huecos[0];
  // Punto del hueco más lejos de sus bordes (el círculo más grande que cabe): ancla del zoom y radio.
  let mejor = { r: -1, x: 0, y: 0 };
  for (let x = h.x0; x <= h.x1; x += 0.5) for (let y = h.y0; y <= h.y1; y += 0.5) {
    if (!dentro(h.pts, x, y)) continue;
    let m = Infinity;
    h.pts.forEach((p, i) => { m = Math.min(m, distSeg(x, y, p, h.pts[(i + 1) % h.pts.length])); });
    if (m > mejor.r) mejor = { r: m, x, y };
  }
  const crema = `M-8000 -8000H${W + 8000}V${H + 8000}H-8000Z${h.d}`;
  return `${INICIO}
  <!-- Pantalla de carga de la portada (generada por scripts/sincronizar-entrada.mjs desde img/logo-jana.svg; no se edita a mano). -->
  <div class="entrada" id="entrada" aria-hidden="true"><svg class="entrada-svg" viewBox="0 0 ${W} ${H}" focusable="false" data-ax="${mejor.x}" data-ay="${mejor.y}" data-r="${(mejor.r * 0.9).toFixed(1)}"><g><path class="entrada-crema" fill-rule="evenodd" d="${crema}"/><path class="entrada-tinta" fill-rule="evenodd" d="${d}"/></g></svg></div>
  <script>
  (function () {
    var el = document.getElementById("entrada");
    if (!el) return;
    function quitar() { if (el.parentNode) el.parentNode.removeChild(el); }
    try {
      // Sale siempre al cargar la portada (también al recargar), salvo al llegar desde otra página de la carta por un
      // enlace interno (o atrás/adelante). «jana-sin-entrada» en sessionStorage la apaga (lo usan las capturas de prueba).
      var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0], tipo = nav ? nav.type : "navigate";
      var interno = document.referrer && document.referrer.indexOf(location.origin + "/") === 0;
      if (sessionStorage.getItem("jana-sin-entrada") || tipo === "back_forward" || (tipo === "navigate" && interno)) return quitar();
      var c = navigator.connection;
      if (!window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches || (c && c.saveData)) return quitar();
      var svg = el.firstChild, g = svg.firstChild, fin = false, raf = 0, t0 = 0;
      var ax = +svg.getAttribute("data-ax"), ay = +svg.getAttribute("data-ay"), r = +svg.getAttribute("data-r");
      el.className += " entrada-activa";
      // Zoom: el hueco de la «a» (círculo de radio r) crece hasta llenar la pantalla desde su centro.
      var caja = svg.getBoundingClientRect(), ppu = caja.width / ${W};
      var px = caja.left + ax * ppu, py = caja.top + ay * ppu;
      var R = Math.sqrt(Math.pow(Math.max(px, innerWidth - px), 2) + Math.pow(Math.max(py, innerHeight - py), 2));
      var S = Math.max(2, R * 1.05 / (r * ppu)), PAUSA = 1100, ZOOM = 1700;   // 2,8 s en total: logo quieto 1,1 s y zoom suave
      // cubic-bezier(0.77, 0, 0.175, 1) (--ease-in-out): arranca despacio, entra deprisa, frena al abrirse la carta
      function curva(x) {
        var lo = 0, hi = 1, t = x, i;
        function b(t, a, c) { var u = 1 - t; return 3 * u * u * t * a + 3 * u * t * t * c + t * t * t; }
        for (i = 0; i < 24; i++) { t = (lo + hi) / 2; if (b(t, 0.77, 0.175) < x) lo = t; else hi = t; }
        return b(t, 0, 1);
      }
      function pinta(k) {
        var s = Math.exp(Math.log(S) * k);   // zoom exponencial: la velocidad percibida es pareja
        g.setAttribute("transform", "translate(" + ax + " " + ay + ") scale(" + s + ") translate(" + (-ax) + " " + (-ay) + ")");
      }
      function paso(ahora) {
        if (fin) return;
        if (!t0) t0 = ahora;
        var k = Math.min(1, Math.max(0, (ahora - t0 - PAUSA) / ZOOM));
        pinta(curva(k));
        if (k >= 1) { fin = true; quitar(); } else raf = requestAnimationFrame(paso);
      }
      function saltar() {   // tocar (o una tecla) la salta: se funde en 200 ms
        if (fin) return;
        fin = true; cancelAnimationFrame(raf);
        el.className += " entrada-salta";
        setTimeout(quitar, 230);
      }
      el.addEventListener("pointerdown", saltar);
      addEventListener("keydown", saltar, { once: true });
      setTimeout(function () { fin = true; quitar(); }, 4200);   // nunca se queda puesta
      raf = requestAnimationFrame(paso);
    } catch (e) { quitar(); }
  })();
  </script>
  ${FIN}`;
}

export function extraerEntrada(html) {
  const i = html.indexOf(INICIO), f = html.indexOf(FIN);
  if (i < 0 || f < i) return null;
  return html.slice(i, f + FIN.length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = path.join(raiz, "index.html");
  const html = fs.readFileSync(f, "utf8");
  const actual = extraerEntrada(html);
  if (actual === null) { console.error("index.html: sin marcadores entrada:inicio / entrada:fin"); process.exit(1); }
  const nuevo = html.replace(actual, bloqueEntrada());
  if (nuevo !== html) fs.writeFileSync(f, nuevo);
  console.log(nuevo !== html ? "entrada: index.html actualizado." : "entrada: sin cambios.");
}
