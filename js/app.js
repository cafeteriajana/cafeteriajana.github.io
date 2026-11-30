/* Cafetería Jana · render de la carta
 * Cada HTML lleva <body data-page="..."> y un <div id="app">. Este archivo lo pinta todo
 * a partir de window.CARTA (data/carta.js) y window.ICONOS (js/iconos.js).
 */
(function () {
  "use strict";

  var C = window.CARTA;
  var I = window.ICONOS;
  var app = document.getElementById("app");
  var pagina = document.body.getAttribute("data-page");
  if (!C || !I || !app) return;

  var DIAS = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
  var DIAS_NOMBRE = { lun: "lunes", mar: "martes", mie: "miércoles", jue: "jueves", vie: "viernes", sab: "sábado", dom: "domingo" };
  var DIAS_ORDEN = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];

  /* ---------- utilidades ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function vacio(v) {
    return v === "" || v === null || v === undefined || (Array.isArray(v) && v.length === 0);
  }
  function num(i) { return (i < 9 ? "0" : "") + (i + 1); }
  function precio(p) {
    return p.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + C.config.moneda;
  }
  function alergeno(id) {
    for (var i = 0; i < C.alergenos.length; i++) if (C.alergenos[i].id === id) return C.alergenos[i];
    return { id: id, nombre: id };
  }
  function titulo(sec) { return esc(sec.titulo) + " <em>" + esc(sec.cursiva) + "</em>"; }
  function todosLosPlatos() {
    var out = [];
    C.secciones.forEach(function (s) { s.platos.forEach(function (p) { out.push({ seccion: s, plato: p }); }); });
    return out;
  }

  /* ---------- fotos con marcador de marca ---------- */
  // src: ruta; alt: texto; extra: { clase, fallback, marcador }
  function foto(src, alt, extra) {
    extra = extra || {};
    return '<img class="foto ' + (extra.clase || "") + '" src="' + esc(src) + '" alt="' + esc(alt) + '"' +
      ' width="1200" height="900" loading="' + (extra.ansioso ? "eager" : "lazy") + '" decoding="async"' +
      ' data-marcador="' + esc(extra.marcador || alt) + '"' +
      (extra.fallback ? ' data-fallback="' + esc(extra.fallback) + '"' : "") +
      ' onerror="JANA.sinFoto(this)">';
  }
  function sinFoto(img) {
    var fb = img.getAttribute("data-fallback");
    if (fb) { img.removeAttribute("data-fallback"); img.src = fb; return; }
    var div = document.createElement("div");
    div.className = "foto-vacia " + img.className.replace(/\bfoto\b/, "").trim();
    if (img.alt) {
      div.setAttribute("role", "img");
      div.setAttribute("aria-label", img.alt + " (foto próximamente)");
    } else {
      div.setAttribute("aria-hidden", "true");
    }
    div.innerHTML = I.arco() + '<span aria-hidden="true">' + esc(img.getAttribute("data-marcador") || C.local.nombre) + "</span>";
    img.onerror = null;
    if (img.parentNode) img.parentNode.replaceChild(div, img);
  }
  window.JANA = { sinFoto: sinFoto };

  /* ---------- horario ---------- */
  function tramosTexto(tramos) {
    return tramos.map(function (t) { return t[0] + " a " + t[1]; }).join(" y de ");
  }
  function hayHorario() {
    var h = C.local.horario;
    if (C.local.horarioPendiente || !h) return false;
    return DIAS_ORDEN.some(function (d) { return !vacio(h[d]); });
  }
  function horarioHoy() {
    if (!hayHorario()) return "";
    var h = C.local.horario, hoy = new Date().getDay();
    if (!vacio(h[DIAS[hoy]])) return "Abierto hoy de " + tramosTexto(h[DIAS[hoy]]);
    for (var i = 1; i < 7; i++) {
      var d = DIAS[(hoy + i) % 7];
      if (!vacio(h[d])) return "Hoy cerrado · abrimos " + (i === 1 ? "mañana" : "el " + DIAS_NOMBRE[d]) + " a las " + h[d][0][0];
    }
    return "";
  }

  /* ---------- piezas comunes ---------- */
  function navItems() {
    var items = C.secciones.map(function (s, i) {
      return { href: s.pagina, id: s.id, texto: s.nav, num: num(i) };
    });
    items.push({ href: "alergenos.html", id: "alergenos", texto: "Alérgenos", aparte: true });
    items.push({ href: "local.html", id: "local", texto: "El local", aparte: true });
    return items;
  }
  function cabecera() {
    var hoy = horarioHoy();
    var lis = navItems().map(function (it) {
      return '<li' + (it.aparte ? ' class="nav-aparte"' : "") + '><a href="' + it.href + '"' +
        (it.id === pagina ? ' aria-current="page"' : "") + ">" +
        (it.num ? '<span class="nav-num" aria-hidden="true">' + it.num + "</span>" : "") +
        esc(it.texto) + "</a></li>";
    }).join("");
    return '<header class="cabecera">' +
      '<div class="cabecera-marca"><a class="logo" href="index.html"' + (pagina === "inicio" ? ' aria-current="page"' : "") + ">" +
      esc(C.local.nombre) + '</a><p class="cabecera-lema">' + esc(C.local.lema) + "</p></div>" +
      I.separador() +
      '<nav aria-label="Secciones de la carta"><ul class="nav-lista">' + lis + "</ul></nav>" +
      (hoy ? '<div class="cabecera-horario"><p>' + esc(hoy) + '</p><a href="local.html#horario">Ver horario</a></div>' : "") +
      "</header>";
  }
  function pie() {
    return '<footer class="pie"><p>Si tienes alguna alergia o intolerancia, consulta a nuestro personal.</p>' +
      '<p><a href="alergenos.html">Ver tabla de alérgenos</a></p></footer>';
  }
  function marco(contenido) {
    app.innerHTML = '<div class="marco">' + cabecera() +
      '<div class="contenido"><main id="contenido" tabindex="-1">' + contenido + "</main>" + pie() + "</div></div>";
    centrarPestana();
    animar();
  }
  function centrarPestana() {
    var lista = app.querySelector(".nav-lista");
    var activa = lista && lista.querySelector('[aria-current="page"]');
    if (!lista || !activa || lista.scrollWidth <= lista.clientWidth) return;
    var li = activa.parentNode;
    lista.scrollLeft = li.offsetLeft - (lista.clientWidth - li.offsetWidth) / 2;
  }
  function animar() {
    var reducir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducir || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("anima");
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -5% 0px" });
    app.querySelectorAll(".ficha").forEach(function (f) { io.observe(f); });
  }

  /* ---------- ficha de plato ---------- */
  function iconosAlergenos(ids) {
    if (vacio(ids)) return "";
    return '<ul class="ficha-alergenos" aria-label="Alérgenos">' + ids.map(function (id) {
      var a = alergeno(id);
      return '<li title="' + esc(a.nombre) + '">' + I.alergeno(id) + "<span>" + esc(a.nombre) + "</span></li>";
    }).join("") + "</ul>";
  }
  function ficha(p, i) {
    var inc = vacio(p.incluye) ? "" :
      '<div class="incluye"><h3>Incluye</h3><ul>' + p.incluye.map(function (x) {
        return "<li>" + I.ui("check") + "<span>" + esc(x) + "</span></li>";
      }).join("") + "</ul></div>";
    return '<article class="ficha" id="' + esc(p.id) + '">' +
      '<figure class="ficha-foto">' + foto("img/platos/" + p.id + ".jpg", p.nombre) +
      '<figcaption class="sello">' + I.sello() + '<span class="sello-precio"><span class="sr">Precio: </span>' + precio(p.precio) + "</span></figcaption></figure>" +
      '<div class="ficha-cuerpo"><p class="ficha-num" aria-hidden="true">' + num(i) + "</p>" +
      "<h2>" + esc(p.nombre) + "</h2>" +
      (vacio(p.descripcion) ? "" : '<p class="ficha-desc">' + esc(p.descripcion) + "</p>") +
      inc +
      (vacio(p.bebida) ? "" : '<p class="pastilla">Incluye ' + esc(p.bebida) + "</p>") +
      iconosAlergenos(p.alergenos) +
      "</div></article>";
  }

  /* ---------- páginas ---------- */
  var PAGINAS = {};

  PAGINAS.inicio = function () {
    var hoy = horarioHoy();
    var botones = C.secciones.map(function (s, i) {
      var p = s.platos[0];
      return '<li><a class="boton-seccion" href="' + s.pagina + '">' +
        (p ? foto("img/platos/" + p.id + ".jpg", "", { marcador: p.nombre }) : "") +
        '<span class="boton-seccion-texto"><span class="boton-seccion-num" aria-hidden="true">' + num(i) + "</span>" +
        '<span class="boton-seccion-titulo">' + titulo(s) + "</span></span></a></li>";
    }).join("");
    marco(
      '<section class="hero">' +
        foto("img/local/fachada.jpg", "Cafetería " + C.local.nombre, { fallback: "img/local/interior-1.jpg", marcador: C.local.nombre, ansioso: true }) +
        '<div class="hero-texto"><h1>' + esc(C.local.nombre) + '</h1><p class="hero-lema">' + esc(C.local.lema) + "</p>" +
        (hoy ? '<p class="pastilla">' + I.ui("reloj") + esc(hoy) + "</p>" : "") + "</div>" +
      "</section>" +
      '<h2 class="sr">Nuestra carta</h2><ul class="secciones">' + botones + "</ul>" +
      '<div class="destacados">' +
        '<a class="destacado" href="alergenos.html"><span>Alérgenos<small>Filtra lo que no puedes tomar</small></span>' + I.ui("flecha") + "</a>" +
        '<a class="destacado" href="local.html"><span>El local<small>Nuestra historia, horario y contacto</small></span>' + I.ui("flecha") + "</a>" +
      "</div>"
    );
    avisosConsola();
  };

  function avisosConsola() {
    var pend = [], rev = [];
    todosLosPlatos().forEach(function (x) {
      if (x.plato.pendiente) pend.push(x.plato.nombre + " (" + precio(x.plato.precio) + ")");
      if (x.plato.revisar) rev.push(x.plato.nombre);
    });
    if (pend.length && window.console) console.warn("[Jana] Precios pendientes de confirmar (" + pend.length + "): " + pend.join(", "));
    if (rev.length && window.console) console.warn("[Jana] Alérgenos por revisar con cocina (" + rev.length + "): " + rev.join(", "));
  }

  function paginaSeccion(sec, i) {
    marco(
      '<header class="titular"><p class="titular-num" aria-hidden="true">' + num(i) + " —</p>" +
      "<h1>" + titulo(sec) + "</h1>" + (vacio(sec.intro) ? "" : "<p>" + esc(sec.intro) + "</p>") + "</header>" +
      '<div class="rejilla' + (sec.platos.some(function (p) { return !vacio(p.incluye); }) ? " rejilla-larga" : "") + '">' +
      sec.platos.map(ficha).join("") + "</div>"
    );
  }

  /* ---------- arranque ---------- */
  var idxSeccion = -1;
  C.secciones.forEach(function (s, i) { if (s.id === pagina) idxSeccion = i; });
  if (idxSeccion >= 0) paginaSeccion(C.secciones[idxSeccion], idxSeccion);
  else if (PAGINAS[pagina]) PAGINAS[pagina]();
})();
