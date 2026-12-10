/* Herramienta interna de revisión de fotos. Datos en datos.js (window.REVISION), generados por
   scripts/preparar-revision.py. Recorte = centro (x, y en fracción del ancho/alto de la foto) y zoom
   (1 = el cuadrado ocupa el lado corto de la foto). Lo mismo que lee scripts/procesar-fotos.mjs. */
(function () {
  "use strict";
  var R = window.REVISION;
  var CLAVE = "jana-revision-fotos";
  var ZOOM_MAX = 3, PASO = 1.08;
  var raiz = document.getElementById("productos");

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function r4(n) { return Math.round(n * 10000) / 10000; }

  /* ---------- estado ---------- */
  var local = {};
  try { local = JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (e) { local = {}; }
  var guardada = (R.seleccion && R.seleccion.productos) || {};

  var estado = {};
  R.productos.forEach(function (p) {
    var porArchivo = {};
    p.candidatas.forEach(function (c) { porArchivo[c.archivo] = c; });
    var previo = local[p.id] || guardada[p.id];
    if (previo && !porArchivo[previo.foto]) previo = null;
    var foto = previo ? previo.foto : (porArchivo[p.elegidaCarta] ? p.elegidaCarta : p.candidatas[0].archivo);
    var recortes = {};
    p.candidatas.forEach(function (c) { recortes[c.archivo] = { x: c.auto.x, y: c.auto.y, zoom: c.auto.zoom }; });
    if (previo && previo.recorte) recortes[foto] = copia(previo.recorte);
    estado[p.id] = { foto: foto, recortes: recortes, estado: previo ? previo.estado || "" : "", nota: previo ? previo.nota || "" : "", formato: "54", porArchivo: porArchivo };
  });

  function salida() {
    var productos = {};
    R.productos.forEach(function (p) {
      var e = estado[p.id], r = e.recortes[e.foto];
      productos[p.id] = { foto: e.foto, recorte: { x: r4(r.x), y: r4(r.y), zoom: r4(r.zoom) }, estado: e.estado, nota: e.nota };
    });
    return productos;
  }
  function recordar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(salida())); } catch (e) { /* sin espacio o modo privado */ }
    contar();
  }

  /* ---------- geometría ---------- */
  function limitar(c, r) {
    r.zoom = Math.min(ZOOM_MAX, Math.max(1, r.zoom));
    var lado = Math.min(c.w, c.h) / r.zoom;
    var mx = lado / 2 / c.w, my = lado / 2 / c.h;
    r.x = Math.min(1 - mx, Math.max(mx, r.x));
    r.y = Math.min(1 - my, Math.max(my, r.y));
    return r;
  }
  // El cuadrado del recorte ocupa todo el ancho del marco; en 5:4 se ve la franja central, como en la ficha.
  function pintar(id) {
    var e = estado[id], c = e.porArchivo[e.foto], r = limitar(c, e.recortes[e.foto]);
    var marco = document.querySelector('[data-marco="' + id + '"]');
    var img = marco.querySelector("img");
    var fw = marco.clientWidth, fh = marco.clientHeight;
    var k = fw / (Math.min(c.w, c.h) / r.zoom);
    img.style.width = c.w + "px";
    img.style.height = c.h + "px";
    img.style.transform = "translate(" + (fw / 2 - r.x * c.w * k) + "px," + (fh / 2 - r.y * c.h * k) + "px) scale(" + k + ")";
  }

  /* ---------- tarjetas ---------- */
  function tarjeta(p) {
    var e = estado[p.id];
    var minis = p.candidatas.map(function (c) {
      return '<button type="button" class="mini" data-foto="' + esc(c.archivo) + '" aria-pressed="' + (c.archivo === e.foto) + '">' +
        '<img src="img/mini-' + esc(c.archivo) + '" alt="" width="320" height="320" loading="lazy">' +
        (c.auto.cabe ? "" : '<em class="aviso-mini">No cabe</em>') +
        (c.archivo === p.elegidaCarta ? '<em class="carta-mini">Carta</em>' : "") +
        "<span>" + esc(c.etiqueta) + "</span></button>";
    }).join("");
    return '<section class="producto" id="' + esc(p.id) + '" data-id="' + esc(p.id) + '">' +
      '<div class="producto-cab"><h2>' + esc(p.nombre) + '</h2><span class="etiqueta">' + (p.estilo === "D" ? "Plato · D" : "Bebida · A cálida") + "</span>" +
      '<span class="marca" data-marca></span></div>' +
      '<div class="minis" role="group" aria-label="Fotos de ' + esc(p.nombre) + '">' + minis + "</div>" +
      '<div class="formatos" role="group" aria-label="Marco"><button type="button" class="boton" data-formato="54">Ficha móvil 5:4</button><button type="button" class="boton" data-formato="11">Cuadrado</button></div>' +
      '<div class="marco" data-marco="' + esc(p.id) + '" role="img" aria-label="Recorte de ' + esc(p.nombre) + '. Arrastra para mover."><img alt="" draggable="false"></div>' +
      '<p class="motivo" data-motivo hidden></p>' +
      '<div class="controles"><button type="button" class="boton icono" data-zoom="-1" aria-label="Alejar">−</button><button type="button" class="boton icono" data-zoom="1" aria-label="Acercar">+</button>' +
      '<button type="button" class="boton" data-auto>Centrar automático</button></div>' +
      '<div class="estados" role="group" aria-label="Estado"><button type="button" class="boton ok" data-estado="ok">✓ OK</button><button type="button" class="boton repetir" data-estado="repetir">↻ Repetir foto</button></div>' +
      '<label class="nota">Nota<textarea data-nota rows="2" placeholder="Qué cambiar, cómo repetirla…">' + esc(e.nota) + "</textarea></label>" +
      "</section>";
  }

  function actualizar(id) {
    var e = estado[id], sec = document.getElementById(id), c = e.porArchivo[e.foto];
    sec.querySelectorAll(".mini").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-foto") === e.foto)); });
    sec.querySelectorAll("[data-formato]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-formato") === e.formato)); });
    sec.querySelectorAll("[data-estado]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-estado") === e.estado)); });
    var marco = sec.querySelector(".marco");
    marco.classList.toggle("cuadrado", e.formato === "11");
    marco.style.aspectRatio = e.formato === "11" ? "1 / 1" : "5 / 4";
    var img = marco.querySelector("img");
    if (img.getAttribute("src") !== "img/" + e.foto) img.src = "img/" + e.foto;
    var motivo = sec.querySelector("[data-motivo]");
    var poco = c.auto.cabe && c.auto.margen < 0.085;
    motivo.hidden = c.auto.cabe && !poco;
    motivo.classList.toggle("leve", poco);
    motivo.textContent = !c.auto.cabe ? "Centrado automático: " + c.auto.motivo + "." :
      poco ? "Cabe entero, pero solo con un " + Math.round(c.auto.margen * 100) + " % de margen." : "";
    var marca = sec.querySelector("[data-marca]");
    marca.className = "marca " + (e.estado || (c.auto.cabe ? "" : "no-cabe"));
    marca.textContent = e.estado === "ok" ? "OK" : e.estado === "repetir" ? "Repetir foto" : (c.auto.cabe ? "" : "No cabe");
    marca.hidden = !marca.textContent;
    pintar(id);
  }

  raiz.innerHTML = R.productos.map(tarjeta).join("");
  R.productos.forEach(function (p) { actualizar(p.id); });

  /* ---------- eventos ---------- */
  raiz.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    var id = b.closest(".producto").getAttribute("data-id"), e = estado[id];
    if (b.hasAttribute("data-foto")) e.foto = b.getAttribute("data-foto");
    else if (b.hasAttribute("data-formato")) e.formato = b.getAttribute("data-formato");
    else if (b.hasAttribute("data-zoom")) e.recortes[e.foto].zoom *= b.getAttribute("data-zoom") === "1" ? PASO : 1 / PASO;
    else if (b.hasAttribute("data-auto")) { var a = e.porArchivo[e.foto].auto; e.recortes[e.foto] = { x: a.x, y: a.y, zoom: a.zoom }; }
    else if (b.hasAttribute("data-estado")) { var v = b.getAttribute("data-estado"); e.estado = e.estado === v ? "" : v; }
    actualizar(id);
    recordar();
  });
  raiz.addEventListener("input", function (ev) {
    if (!ev.target.hasAttribute("data-nota")) return;
    estado[ev.target.closest(".producto").getAttribute("data-id")].nota = ev.target.value;
    recordar();
  });

  // Arrastrar (un dedo o ratón) y pellizcar (dos dedos). La rueda del ratón hace zoom.
  var dedos = {}, gesto = null;
  function datosGesto(id) {
    var e = estado[id], c = e.porArchivo[e.foto], marco = document.querySelector('[data-marco="' + id + '"]');
    var ps = Object.keys(dedos).map(function (k) { return dedos[k]; });
    var d = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0;
    var cx = ps.reduce(function (s, p) { return s + p.x; }, 0) / ps.length, cy = ps.reduce(function (s, p) { return s + p.y; }, 0) / ps.length;
    return { id: id, inicio: copia(e.recortes[e.foto]), d: d, cx: cx, cy: cy, k: marco.clientWidth / (Math.min(c.w, c.h) / e.recortes[e.foto].zoom), c: c };
  }
  raiz.addEventListener("pointerdown", function (ev) {
    var marco = ev.target.closest(".marco");
    if (!marco) return;
    marco.setPointerCapture(ev.pointerId);
    dedos[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    gesto = datosGesto(marco.getAttribute("data-marco"));
  });
  raiz.addEventListener("pointermove", function (ev) {
    if (!gesto || !dedos[ev.pointerId]) return;
    dedos[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    var g = datosGesto(gesto.id), r = estado[gesto.id].recortes[estado[gesto.id].foto];
    r.zoom = gesto.d && g.d ? gesto.inicio.zoom * g.d / gesto.d : gesto.inicio.zoom;
    r.x = gesto.inicio.x - (g.cx - gesto.cx) / (gesto.c.w * gesto.k);
    r.y = gesto.inicio.y - (g.cy - gesto.cy) / (gesto.c.h * gesto.k);
    pintar(gesto.id);
  });
  function soltar(ev) {
    if (!dedos[ev.pointerId]) return;
    delete dedos[ev.pointerId];
    if (!gesto) return;
    var id = gesto.id;
    gesto = Object.keys(dedos).length ? datosGesto(id) : null;
    if (!gesto) { actualizar(id); recordar(); }
  }
  raiz.addEventListener("pointerup", soltar);
  raiz.addEventListener("pointercancel", soltar);
  raiz.addEventListener("wheel", function (ev) {
    var marco = ev.target.closest(".marco");
    if (!marco) return;
    ev.preventDefault();
    var id = marco.getAttribute("data-marco"), e = estado[id];
    e.recortes[e.foto].zoom *= ev.deltaY < 0 ? PASO : 1 / PASO;
    pintar(id);
    recordar();
  }, { passive: false });
  window.addEventListener("resize", function () { R.productos.forEach(function (p) { pintar(p.id); }); });

  /* ---------- guardar ---------- */
  function contar() {
    var n = R.productos.filter(function (p) { return estado[p.id].estado; }).length;
    document.getElementById("cuenta").textContent = n + " de " + R.productos.length + " revisados";
  }
  var temporizador;
  function avisar(texto) {
    var a = document.getElementById("aviso");
    a.textContent = texto;
    a.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { a.hidden = true; }, 6000);
  }
  document.getElementById("guardar").addEventListener("click", function () {
    var datos = {
      _ayuda: "Revisión de fotos de Adam para scripts/procesar-fotos.mjs. Por producto: foto (archivo de fotos-originales/), recorte {x, y: centro en fracción del ancho/alto de la foto ya orientada; zoom: 1 = el cuadrado ocupa el lado corto}, estado ok/repetir (vacío = sin revisar) y nota.",
      guardado: new Date().toISOString(),
      productos: salida()
    };
    var texto = JSON.stringify(datos, null, 2) + "\n";
    // 1) Descarga seleccion.json (pásalo a fotos-originales/).
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
    a.download = "seleccion.json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    // 2) Si la sirve npm run servir -- --estilos, la guarda también directamente en fotos-originales/seleccion.json.
    fetch("../guardar-seleccion", { method: "POST", headers: { "content-type": "application/json" }, body: texto })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (r) { avisar("Guardado en el ordenador: fotos-originales/seleccion.json (" + r.productos + " productos). También se ha descargado."); })
      .catch(function () { avisar("Descargado seleccion.json. Pásalo a fotos-originales/ en el ordenador."); });
  });
  contar();
})();
