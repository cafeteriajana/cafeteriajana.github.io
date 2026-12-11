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
  // Visita ya empezada: la pantalla de carga de la portada (index.html) solo sale si se abre la web por la portada.
  try { sessionStorage.setItem("jana-visto", "1"); } catch (e) { /* sin sessionStorage: nada */ }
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
  // null = aún sin precio (lo dirá Jana): se muestra "Consultar".
  function precio(p) {
    if (p === null || p === undefined) return "Consultar";
    return p.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + C.config.moneda;
  }
  function alergeno(id) {
    for (var i = 0; i < C.alergenos.length; i++) if (C.alergenos[i].id === id) return C.alergenos[i];
    return { id: id, nombre: id };
  }
  // Logo (2026-12-11): vector negro de la marca (letras JANA con la taza), sin el lema de abajo. El nombre va en el alt.
  function logo(clase) {
    return '<img class="logo-img' + (clase ? " " + clase : "") + '" src="img/logo-jana.svg" alt="' + esc(C.local.nombre) + '" width="1136" height="639">';
  }
  function titulo(sec) { return esc(sec.titulo) + " <em>" + esc(sec.cursiva) + "</em>"; }
  function todosLosPlatos() {
    var out = [];
    C.secciones.forEach(function (s) { s.platos.forEach(function (p) { out.push({ seccion: s, plato: p }); }); });
    return out;
  }

  /* ---------- fotos con marcador de marca ---------- */
  // src: ruta; alt: texto; extra: { clase, fallback, marcador, srcset, sizes, ancho, alto }
  function foto(src, alt, extra) {
    extra = extra || {};
    return '<img class="foto ' + (extra.clase || "") + '" src="' + esc(src) + '" alt="' + esc(alt) + '"' +
      (extra.srcset ? ' srcset="' + esc(extra.srcset) + '" sizes="' + esc(extra.sizes || "100vw") + '"' : "") +
      ' width="' + (extra.ancho || 1200) + '" height="' + (extra.alto || 900) + '" loading="' + (extra.ansioso ? "eager" : "lazy") + '" decoding="async"' +
       ' data-marcador="' + esc(extra.marcador != null ? extra.marcador : alt) + '"' +
      (extra.fallback ? ' data-fallback="' + esc(extra.fallback) + '"' : "") +
      ' onerror="JANA.sinFoto(this)">';
  }
  // Foto de un plato: WebP 600/1200 (cuadrada). Solo se llama con platos con foto nueva (p.webp): los demás
  // se pintan como tarjeta de texto (fichaTexto) y ya no hay JPG antiguos.
  // sizes: ficha a todo el ancho en móvil, media columna en tableta y ~360 px en ordenador.
  var SIZES_FICHA = "(min-width: 960px) 420px, (min-width: 600px) 50vw, 100vw";
  var SIZES_BOTON = "(min-width: 960px) 160px, 120px";
  // Foto dentro del arco morisco: recortada con su forma (clip-path #arco-recorte) y con la línea dorada encima.
  function enArco(html) {
    return html ? '<span class="arco-marco">' + html + I.arcoLinea() + "</span>" : "";
  }
  // Versión de las fotos (config.fotos en carta.js): cambia la URL cuando se rehacen las fotos, así el móvil no enseña
  // la que tenía guardada en caché con el mismo nombre de archivo.
  var V = C.config && C.config.fotos ? "?v=" + encodeURIComponent(C.config.fotos) : "";
  function fotoPlato(p, alt, extra) {
    extra = extra || {};
    if (!p.webp) return "";
    var base = "img/platos/" + p.id;
    extra.srcset = base + "-600.webp" + V + " 600w, " + base + "-1200.webp" + V + " 1200w";
    extra.ancho = 1200; extra.alto = 960;   // fotos de platos 5:4 (fotos-v1.py)
    return foto(base + "-600.webp" + V, alt, extra);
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
    var marcador = img.getAttribute("data-marcador");
    div.innerHTML = I.arco() + (marcador ? '<span aria-hidden="true">' + esc(marcador) + "</span>" : "");
    img.onerror = null;
    if (img.parentNode) img.parentNode.replaceChild(div, img);
  }
  // QR que falta (o con TU_USUARIO en config.url): aviso en su sitio y sin botón Imprimir,
  // para que nadie imprima un QR que lleve a un 404.
  function qrPendienteHtml() {
    return '<div class="qr-pendiente" role="status"><p>QR pendiente</p>' +
      "<small>Pon el usuario de GitHub en config.url y ejecuta npm run&nbsp;qr.</small></div>";
  }
  function qrPendiente(img) {
    img.insertAdjacentHTML("afterend", qrPendienteHtml());
    img.remove();
    var b = document.getElementById("imprimir");
    if (b) b.remove();
  }
  window.JANA = { sinFoto: sinFoto, qrPendiente: qrPendiente };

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
    // "El local" no sale en el menú mientras no haya fotos del local (decisión de la clienta, 2026-12-10).
    if (!vacio(C.local.fotos)) items.push({ href: "local.html", id: "local", texto: "El local", aparte: true });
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
      logo() + '</a><p class="cabecera-lema">' + esc(C.local.lema) + "</p></div>" +
      I.separador() +
      '<nav aria-label="Secciones de la carta"><ul class="nav-lista">' + lis + "</ul></nav>" +
      (hoy ? '<div class="cabecera-horario"><p>' + esc(hoy) + '</p><a href="local.html#horario">Ver horario</a></div>' : "") +
      "</header>";
  }
  function pie() {
    return '<footer class="pie"><p>Si tienes alguna alergia o intolerancia, consulta a nuestro personal.</p>' +
      (pagina === "alergenos" ? "" : '<p><a href="alergenos.html">Ver tabla de alérgenos</a></p>') + "</footer>";
  }
  function marco(contenido) {
    app.innerHTML = '<div class="marco">' + cabecera() +
      '<div class="contenido"><main id="contenido" tabindex="-1">' + contenido + "</main>" + pie() + "</div></div>" + I.arcoRecorte();
    centrarPestana();
    animar();
    zoom();
  }
  function centrarPestana() {
    var lista = app.querySelector(".nav-lista");
    var activa = lista && lista.querySelector('[aria-current="page"]');
    if (!lista || !activa || lista.scrollWidth <= lista.clientWidth) return;
    var li = activa.parentNode;
    lista.scrollLeft = li.offsetLeft - (lista.clientWidth - li.offsetWidth) / 2;
  }
  // Entradas (emil-design-eng: transform y opacity, --ease-out, solo la primera vez que entran en pantalla):
  // - títulos (.titular, .bloque-titulo, .indice-titulo): fundido + 12 px, 450 ms;
  // - fichas e índice de secciones: fundido + 10 px, escalonados 50 ms (máx. 4 pasos) entre los que entran a la vez.
  // Si un scroll rápido salta elementos de un grupo, al mostrar uno se muestran también los anteriores.
  // Con prefers-reduced-motion (o sin IntersectionObserver) no se anima nada.
  function animar() {
    var reducir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducir || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("anima");
    var titulos = [].slice.call(app.querySelectorAll(".titular, .bloque-titulo, .indice-titulo"));
    var grupo = [].slice.call(app.querySelectorAll(".ficha, .secciones > li"));
    titulos.forEach(function (t) { t.classList.add("aparece"); });
    grupo.forEach(function (f) { f.classList.add("aparece"); });
    var io = new IntersectionObserver(function (entradas) {
      var n = 0;
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        var k = grupo.indexOf(e.target);
        if (k < 0) { e.target.classList.add("visible"); io.unobserve(e.target); return; }
        for (; k >= 0 && !grupo[k].classList.contains("visible"); k--) {
          grupo[k].style.setProperty("--retraso", Math.min(n++, 4) * 50 + "ms");
          grupo[k].classList.add("visible");
          io.unobserve(grupo[k]);
        }
      });
    }, { rootMargin: "0px 0px -5% 0px" });
    titulos.concat(grupo).forEach(function (f) { io.observe(f); });
  }

  // Foto ampliada: al tocar la foto o la ficha de un plato con foto, la foto de 1200 px a pantalla completa
  // sobre un velo oscuro, con nombre y precio. Se cierra tocando fuera, con la X, deslizando hacia abajo
  // (móvil) o con Esc. Abre con escala desde la ficha (280 ms) y cierra hacia ella (200 ms); con Esc o con
  // prefers-reduced-motion, sin animación. Bloquea el scroll de fondo; el foco va a la X y vuelve a la foto.
  function zoom() {
    if (!app.querySelector("[data-zoom]")) return;
    var reducir = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
    var capa = document.createElement("div");
    capa.className = "zoom";
    capa.hidden = true;
    capa.setAttribute("role", "dialog");
    capa.setAttribute("aria-modal", "true");
    capa.innerHTML = '<div class="zoom-velo"></div><button class="zoom-cerrar" type="button" aria-label="Cerrar foto">' + I.ui("cerrar") + "</button>" +
      '<figure class="zoom-figura">' + enArco('<img class="zoom-foto" alt="" width="1200" height="960" decoding="async">') +
      '<figcaption class="zoom-pie"><span class="zoom-nombre"></span><span class="zoom-precio"></span></figcaption></figure>';
    // Solo está en el DOM mientras está abierto (sin <img> vacía en la página).
    var velo = capa.querySelector(".zoom-velo"), figura = capa.querySelector(".zoom-figura"), img = capa.querySelector(".zoom-foto"), cerrarBtn = capa.querySelector(".zoom-cerrar");
    var origen = null, abierto = false;
    var CURVA = "cubic-bezier(0.23, 1, 0.32, 1)";   // = --ease-out

    function plato(id) {
      for (var s = 0; s < C.secciones.length; s++)
        for (var k = 0; k < C.secciones[s].platos.length; k++) if (C.secciones[s].platos[k].id === id) return C.secciones[s].platos[k];
    }
    // Escala y desplazamiento que llevan la foto grande al sitio de la foto de la ficha (solo transform).
    function desdeFicha() {
      var a = origen && origen.querySelector("img"), b = img.getBoundingClientRect();
      if (!a || !b.width) return null;
      var r = a.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return null;   // la ficha no se ve: solo fundido
      return "translate(" + (r.left + r.width / 2 - (b.left + b.width / 2)) + "px," + (r.top + r.height / 2 - (b.top + b.height / 2)) + "px) scale(" + (r.width / b.width) + ")";
    }
    function abrir(boton) {
      var p = plato(boton.getAttribute("data-zoom"));
      if (!p || abierto) return;
      origen = boton; abierto = true;
      var mini = boton.querySelector("img");
      img.src = mini && mini.currentSrc ? mini.currentSrc : "img/platos/" + p.id + "-600.webp" + V;   // la que ya está cargada
      var grande = new Image();
      grande.onload = function () { if (abierto && origen === boton) img.src = grande.src; };
      grande.src = "img/platos/" + p.id + "-1200.webp" + V;
      img.alt = p.alt || p.nombre;
      capa.setAttribute("aria-label", "Foto de " + p.nombre);
      capa.querySelector(".zoom-nombre").textContent = p.nombre;
      capa.querySelector(".zoom-precio").textContent = precio(p.precio);
      var ancho = window.innerWidth - document.documentElement.clientWidth;   // sin salto al quitar la barra de scroll
      document.documentElement.classList.add("sin-scroll");
      if (ancho > 0) document.documentElement.style.paddingRight = ancho + "px";
      document.body.appendChild(capa);
      capa.hidden = false;
      cerrarBtn.focus({ preventScroll: true });
      if (reducir()) return;
      var t = desdeFicha();
      velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });   // solo el fondo; la foto no se transparenta
      cerrarBtn.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
      figura.animate(t ? [{ transform: t }, { transform: "none" }] : [{ transform: "scale(.96)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: 280, easing: CURVA });
    }
    function cerrar(animado) {
      if (!abierto) return;
      abierto = false;
      var fin = function () {
        capa.hidden = true;
        figura.style.transform = ""; velo.style.opacity = "";
        img.removeAttribute("src");
        capa.remove();
        document.documentElement.classList.remove("sin-scroll");
        document.documentElement.style.paddingRight = "";
        if (origen) origen.focus({ preventScroll: true });
      };
      if (!animado || reducir()) return fin();
      var t = desdeFicha(), actual = getComputedStyle(figura).transform;
      figura.animate([{ transform: actual === "none" ? "none" : actual, opacity: 1 }, t ? { transform: t, opacity: 1 } : { transform: "translateY(24px) scale(.96)", opacity: 0 }],
        { duration: 200, easing: CURVA, fill: "forwards" });
      capa.querySelector(".zoom-pie").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-out", fill: "forwards" });
      cerrarBtn.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "ease-out", fill: "forwards" });
      velo.animate([{ opacity: getComputedStyle(velo).opacity }, { opacity: 0 }], { duration: 200, easing: "ease-out", fill: "forwards" })
        .onfinish = function () { capa.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); fin(); };
    }

    // Tocar la foto o cualquier parte de la ficha (salvo enlaces o botones de dentro) abre la foto.
    app.addEventListener("click", function (e) {
      var boton = e.target.closest("[data-zoom]");
      if (!boton) {
        var f = e.target.closest(".ficha");
        if (!f || e.target.closest("a, button") || String(window.getSelection && window.getSelection())) return;
        boton = f.querySelector("[data-zoom]");
      }
      if (boton) abrir(boton);
    });
    cerrarBtn.addEventListener("click", function () { cerrar(true); });
    capa.addEventListener("click", function (e) {
      if (arrastre.movido) { arrastre.movido = false; return; }
      if (!e.target.closest(".zoom-foto, .zoom-pie, .zoom-cerrar")) cerrar(true);
    });
    document.addEventListener("keydown", function (e) {
      if (!abierto) return;
      if (e.key === "Escape") { e.preventDefault(); cerrar(false); }   // teclado: sin animación
      else if (e.key === "Tab") { e.preventDefault(); cerrarBtn.focus(); }   // el único control del diálogo
    });

    // Deslizar hacia abajo para cerrar (móvil): la foto sigue al dedo y el velo se aclara; se cierra si baja
    // más de 90 px o con un gesto rápido (velocidad > 0,11 px/ms); si no, vuelve a su sitio.
    var arrastre = { id: null, y: 0, t: 0, dy: 0, v: 0, movido: false };
    capa.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" || arrastre.id !== null || e.target.closest(".zoom-cerrar")) return;
      arrastre.id = e.pointerId; arrastre.y = e.clientY; arrastre.t = Date.now(); arrastre.dy = 0; arrastre.v = 0;
      figura.getAnimations().forEach(function (a) { a.cancel(); });
    });
    capa.addEventListener("pointermove", function (e) {
      if (e.pointerId !== arrastre.id) return;
      var dy = e.clientY - arrastre.y, ahora = Date.now();
      dy = dy > 0 ? dy : dy / 4;   // hacia arriba, con freno
      arrastre.v = (dy - arrastre.dy) / Math.max(1, ahora - arrastre.t);   // velocidad del último tramo (px/ms)
      arrastre.dy = dy; arrastre.t = ahora;
      if (Math.abs(arrastre.dy) > 4) arrastre.movido = true;
      figura.style.transform = "translateY(" + arrastre.dy + "px)";
      velo.style.opacity = String(Math.max(0.35, 1 - Math.max(0, arrastre.dy) / 500));
    });
    function soltar(e) {
      if (e.pointerId !== arrastre.id) return;
      arrastre.id = null;
      var v = Date.now() - arrastre.t > 100 ? 0 : arrastre.v;   // si el dedo se paró antes de soltar, no hay impulso
      if (arrastre.dy > 90 || (arrastre.dy > 20 && v > 0.11)) return cerrar(true);
      var desde = figura.style.transform;
      figura.style.transform = ""; velo.style.opacity = "";
      if (desde && !reducir()) figura.animate([{ transform: desde }, { transform: "none" }], { duration: 200, easing: CURVA });
    }
    capa.addEventListener("pointerup", soltar);
    capa.addEventListener("pointercancel", soltar);
  }

  /* ---------- ficha de plato ---------- */
  var CONSULTA = "Consulta los alérgenos al personal";
  // Alérgenos de la ficha: iconos, o el aviso si aún no están confirmados (nunca estimados).
  function alergenosFicha(p) {
    return p.alergenosPendientes ? '<p class="alergenos-consulta">' + esc(CONSULTA) + "</p>" : iconosAlergenos(p.alergenos);
  }
  function iconosAlergenos(ids) {
    if (vacio(ids)) return "";
    return '<ul class="ficha-alergenos" aria-label="Alérgenos">' + ids.map(function (id) {
      var a = alergeno(id);
      return '<li title="' + esc(a.nombre) + '">' + I.alergeno(id) + "<span>" + esc(a.nombre) + "</span></li>";
    }).join("") + "</ul>";
  }
  // Ficha con foto nueva (webp): foto en arco; nombre y precio en la misma línea, como en la tarjeta de texto.
  function ficha(p, i) {
    return '<article class="ficha" id="' + esc(p.id) + '">' +
      // La foto es un botón: al tocarla (o la ficha) se abre en grande (zoom(), abajo).
      '<figure class="ficha-foto"><button class="foto-boton" type="button" data-zoom="' + esc(p.id) + '" aria-label="Ver foto de ' + esc(p.nombre) + '">' +
      enArco(fotoPlato(p, p.alt || p.nombre, { sizes: SIZES_FICHA, marcador: p.nombre })) + "</button></figure>" +
      cabezaFicha(p, i) + '<div class="ficha-cuerpo">' + opciones(p) + cuerpoFicha(p) + "</div></article>";
  }
  // Plato aún sin foto de la sesión: tarjeta solo de texto, con el precio junto al nombre (nunca un hueco de foto).
  function fichaTexto(p, i) {
    return '<article class="ficha ficha-texto" id="' + esc(p.id) + '">' +
      cabezaFicha(p, i) + '<div class="ficha-cuerpo">' + opciones(p) + cuerpoFicha(p) + "</div></article>";
  }
  // Número + nombre y precio. Va aparte del cuerpo: en filas de fichas (desde 600 px) la cabeza de todas las tarjetas de
  // una fila tiene la misma altura (subgrid), así un nombre en dos líneas no descuadra el texto de las demás.
  function cabezaFicha(p, i) {
    return '<div class="ficha-cabeza"><p class="ficha-num" aria-hidden="true">' + num(i) + "</p>" + tituloPrecio(p) + "</div>";
  }
  // Nombre y precio en la misma línea (precio en texto, sin sello), igual en todas las fichas.
  function tituloPrecio(p) {
    return '<div class="ficha-titulo"><h2>' + esc(p.nombre) + "</h2>" +
      '<p class="ficha-precio"><span class="sr">Precio: </span>' + precio(p.precio) + "</p></div>";
  }
  // Opciones o sabores: etiquetas pequeñas bajo el nombre, siempre visibles ("Nutella · Pistacho").
  function opciones(p) {
    if (vacio(p.opciones)) return "";
    return '<p class="opciones">' + (vacio(p.opcionesTitulo) ? '<span class="sr">Opciones: </span>' :
      '<span class="opciones-titulo">' + esc(p.opcionesTitulo) + "</span>") +
      p.opciones.map(function (o) { return '<span class="opcion">' + esc(o) + "</span>"; }).join("") + "</p>";
  }
  function cuerpoFicha(p) {
    var inc = vacio(p.incluye) ? "" :
      '<div class="incluye"><h3>Incluye</h3><ul>' + p.incluye.map(function (x) {
        return "<li>" + I.ui("check") + "<span>" + esc(x) + "</span></li>";
      }).join("") + "</ul></div>";
    return (vacio(p.explica) ? "" : '<p class="ficha-explica">' + esc(p.explica) + "</p>") +
      (vacio(p.descripcion) ? "" : '<p class="ficha-desc">' + esc(p.descripcion) + "</p>") +
      inc +
      (vacio(p.bebida) || !vacio(p.opciones) ? "" : '<p class="pastilla">' + I.ui("taza") + "Incluye " + esc(p.bebida) + "</p>") +
      alergenosFicha(p);
  }
  // Primer plato de una sección (o de toda la carta) con foto nueva.
  function platoConFoto(platos) {
    for (var k = 0; k < platos.length; k++) if (platos[k].webp) return platos[k];
    return null;
  }

  /* ---------- páginas ---------- */
  var PAGINAS = {};

  PAGINAS.inicio = function () {
    var hoy = horarioHoy();
    var primera = C.secciones[0];
    // Foto de la portada: un plato de la sesión (las fotos del local aún no existen).
    var portada = platoConFoto(todosLosPlatos().map(function (x) { return x.plato; }));
    var botones = C.secciones.map(function (s, i) {
      var p = platoConFoto(s.platos), n = s.platos.length;
      return '<li><a class="boton-seccion" href="' + s.pagina + '">' +
        (p ? '<span class="boton-seccion-foto">' + enArco(fotoPlato(p, "", { marcador: p.nombre, sizes: SIZES_BOTON })) + "</span>"
           : '<span class="boton-seccion-foto sin-foto" aria-hidden="true">' + I.arco() + "<span>" + num(i) + "</span></span>") +
        '<span class="boton-seccion-texto"><span class="boton-seccion-num" aria-hidden="true">' + num(i) + "</span>" +
        '<span class="boton-seccion-titulo">' + titulo(s) + "</span>" +
        '<span class="boton-seccion-cuenta">' + n + " " + (s.id === "bebidas" ? (n === 1 ? "bebida" : "bebidas") : (n === 1 ? "plato" : "platos")) + "</span></span>" +
        I.ui("flecha", "boton-seccion-flecha") + "</a></li>";
    }).join("");
    marco(
      '<section class="hero">' +
        '<div class="hero-texto"><h1>' + logo() + '</h1><p class="hero-lema">' + esc(C.local.lema) + "</p>" +
        (hoy ? '<p class="pastilla">' + I.ui("reloj") + esc(hoy) + "</p>" : "") +
        '<div class="hero-acciones">' +
          (primera ? '<a class="boton" href="' + primera.pagina + '">Ver la carta' + I.ui("flecha") + "</a>" : "") +
          '<a class="boton boton-claro" href="alergenos.html">Alérgenos</a>' +
        "</div></div>" +
        (portada ? '<div class="hero-foto">' +
          enArco(fotoPlato(portada, portada.alt || portada.nombre, { marcador: "", ansioso: true, sizes: "(min-width: 960px) 44rem, 100vw" })) +
        "</div>" : "") +
      "</section>" +
      '<section class="indice" aria-labelledby="indice-titulo"><h2 id="indice-titulo" class="indice-titulo">Nuestra <em>carta</em></h2>' +
      '<ul class="secciones">' + botones + "</ul></section>" +
      '<div class="destacados">' +
        '<a class="destacado" href="alergenos.html"><span>Alérgenos<small>' + (todosLosPlatos().every(function (x) { return x.plato.alergenosPendientes; }) ? "Pendientes de confirmar: consulta al personal" : "Filtra lo que no puedes tomar") + '</small></span>' + I.ui("flecha") + "</a>" +
        (vacio(C.local.fotos) ? "" :   // sin fotos del local, "El local" no se enseña (como en el menú)
          '<a class="destacado" href="local.html"><span>El local<small>' + esc(resumenLocal()) + "</small></span>" + I.ui("flecha") + "</a>") +
      "</div>"
    );
    avisosConsola();
  };

  // Subtítulo de "El local" según los datos que existan (no promete horario ni contacto vacíos).
  function resumenLocal() {
    var L = C.local, partes = ["Nuestra historia"];
    if (!vacio(L.fotos)) partes.push("fotos");
    if (hayHorario()) partes.push("horario");
    if (!vacio(L.direccion) || !vacio(L.telefono) || !vacio(L.mapsUrl) || instagram()) partes.push("contacto");
    return partes.length === 1 ? partes[0] : partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1];
  }

  function avisosConsola() {
    var pend = [], rev = [];
    todosLosPlatos().forEach(function (x) {
      if (x.plato.pendiente) pend.push(x.plato.nombre + " (" + precio(x.plato.precio) + ")");
      if (x.plato.revisar) rev.push(x.plato.nombre);
    });
    if (pend.length && window.console) console.warn("[Jana] Precios pendientes de confirmar (" + pend.length + "): " + pend.join(", "));
    if (rev.length && window.console) console.warn("[Jana] Alérgenos por revisar con cocina (" + rev.length + "): " + rev.join(", "));
  }

  PAGINAS.alergenos = function () {
    var chips = C.alergenos.map(function (a) {
      return '<li><button type="button" class="chip" aria-pressed="false" data-id="' + esc(a.id) + '">' +
        I.alergeno(a.id) + "<span>" + esc(a.nombre) + "</span></button></li>";
    }).join("");

    var cabeza = '<tr><th scope="col" class="col-plato">Plato</th>' + C.alergenos.map(function (a) {
      return '<th scope="col" class="col-alergeno" title="' + esc(a.nombre) + '">' +
        '<span class="col-nombre">' + esc(a.nombre) + "</span>" + I.alergeno(a.id) + "</th>";
    }).join("") + "</tr>";
    var cuerpo = C.secciones.map(function (s) {
      return '<tbody><tr class="fila-seccion"><th scope="colgroup" colspan="' + (C.alergenos.length + 1) + '">' + titulo(s) + "</th></tr>" +
        s.platos.map(function (p) {
          var fila = '<tr data-alergenos="' + esc(p.alergenos.join(" ")) + '"' + (p.alergenosPendientes ? ' data-consultar=""' : "") +
            '><th scope="row">' + esc(p.nombre) + '<span class="estado" aria-live="off"></span></th>';
          if (p.alergenosPendientes) return fila + '<td class="consultar" colspan="' + C.alergenos.length + '">' + esc(CONSULTA) + "</td></tr>";
          return fila +
            C.alergenos.map(function (a) {
              var si = p.alergenos.indexOf(a.id) >= 0;
              return si ? '<td class="si" data-id="' + esc(a.id) + '">' + I.alergeno(a.id) + '<span class="sr">Contiene ' + esc(a.nombre.toLowerCase()) + "</span></td>"
                        : '<td><span class="sr">No</span></td>';
            }).join("") + "</tr>";
        }).join("") + "</tbody>";
    }).join("");

    var lista = C.secciones.map(function (s) {
      return '<section class="grupo-alergenos"><h2>' + titulo(s) + "</h2><ul>" + s.platos.map(function (p) {
        return '<li class="plato-alergenos" data-alergenos="' + esc(p.alergenos.join(" ")) + '"' + (p.alergenosPendientes ? ' data-consultar=""' : "") +
          '><div class="plato-alergenos-cab"><h3>' + esc(p.nombre) + '</h3><span class="estado"></span></div>' +
          (p.alergenosPendientes ? alergenosFicha(p) :
            vacio(p.alergenos) ? '<p class="sin-alergenos">Sin alérgenos declarados</p>' : iconosAlergenos(p.alergenos)) + "</li>";
      }).join("") + "</ul></section>";
    }).join("");

    // Mientras ningún plato tenga los alérgenos confirmados (decisión de Adam, 2026-12-11), el filtro no puede decir
    // nada útil (todo saldría «Consulta al personal») y la tabla serían 14 columnas vacías: solo se pinta la lista
    // por secciones con el aviso. En cuanto un plato tenga alérgenos confirmados, vuelven el filtro y la tabla.
    if (todosLosPlatos().every(function (x) { return x.plato.alergenosPendientes; })) {
      marco(
        '<header class="titular"><h1>Tabla de <em>alérgenos</em></h1>' +
        "<p>Los alérgenos de la carta están pendientes de confirmar. Si tienes alguna alergia o intolerancia, " +
        "consulta al personal antes de pedir.</p></header>" +
        '<div class="lista-alergenos lista-sola">' + lista + "</div>"
      );
      return;
    }
    marco(
      '<header class="titular"><h1>Tabla de <em>alérgenos</em></h1>' +
      "<p>Marca lo que no puedes tomar y te indicamos qué platos son aptos para ti.</p></header>" +
      '<section class="filtro" aria-labelledby="filtro-titulo"><h2 id="filtro-titulo">No puedo tomar…</h2>' +
      '<ul class="chips">' + chips + "</ul>" +
      '<div class="filtro-pie"><p class="resumen" role="status"></p>' +
      '<button type="button" class="boton-borrar" hidden>Borrar selección</button></div></section>' +
      '<div class="tabla-scroll"><table class="tabla-alergenos"><caption class="sr">Alérgenos de cada plato</caption>' +
      "<thead>" + cabeza + "</thead>" + cuerpo + "</table></div>" +
      '<div class="lista-alergenos">' + lista + "</div>"
    );

    var seleccion = [];
    var resumen = app.querySelector(".resumen");
    var borrar = app.querySelector(".boton-borrar");
    var total = todosLosPlatos().length;
    var confirmados = todosLosPlatos().filter(function (x) { return !x.plato.alergenosPendientes; }).length;

    function aplicar() {
      var aptos = 0;
      app.querySelectorAll("[data-alergenos]").forEach(function (el) {
        var tiene = el.getAttribute("data-alergenos").split(" ").filter(function (id) { return id && seleccion.indexOf(id) >= 0; });
        var estado = el.querySelector(".estado");
        // Alérgenos sin confirmar: nunca "apto"; se remite al personal.
        if (el.hasAttribute("data-consultar")) {
          el.classList.toggle("no-apto", seleccion.length > 0);
          el.classList.remove("apto");
          estado.textContent = seleccion.length ? "Consulta al personal" : "";
          return;
        }
        el.classList.toggle("no-apto", seleccion.length > 0 && tiene.length > 0);
        el.classList.toggle("apto", seleccion.length > 0 && tiene.length === 0);
        estado.textContent = !seleccion.length ? "" :
          tiene.length ? "Contiene: " + tiene.map(function (id) { return alergeno(id).nombre.toLowerCase(); }).join(", ") : "Apto";
        if (el.tagName === "LI" && !tiene.length) aptos++;
      });
      app.querySelectorAll(".tabla-alergenos td[data-id]").forEach(function (td) {
        td.classList.toggle("marcado", seleccion.indexOf(td.getAttribute("data-id")) >= 0);
      });
      app.querySelectorAll(".col-alergeno").forEach(function (th, i) {
        th.classList.toggle("marcado", seleccion.indexOf(C.alergenos[i].id) >= 0);
      });
      // Mientras ningún plato tenga los alérgenos confirmados no se cuenta "0 de N aptos": se remite al personal.
      resumen.textContent = !seleccion.length ? "Puedes marcar varios." :
        confirmados ? aptos + " de " + total + " platos aptos para ti." :
        "Los alérgenos están pendientes de confirmar: consulta al personal.";
      borrar.hidden = !seleccion.length;
    }
    app.querySelectorAll(".chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-id"), i = seleccion.indexOf(id);
        if (i >= 0) seleccion.splice(i, 1); else seleccion.push(id);
        b.setAttribute("aria-pressed", i < 0 ? "true" : "false");
        aplicar();
      });
    });
    borrar.addEventListener("click", function () {
      seleccion = [];
      app.querySelectorAll(".chip").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      aplicar();
      app.querySelector(".chip").focus();
    });
    aplicar();
  };

  function instagram() {
    var h = String(C.local.instagram || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/^@/, "").replace(/\/.*$/, "");
    return h ? { usuario: "@" + h, url: "https://www.instagram.com/" + encodeURIComponent(h) + "/" } : null;
  }
  function nombreFoto(n) {
    var t = n.replace(/-\d+$/, "").replace(/-/g, " ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  PAGINAS.local = function () {
    var L = C.local, partes = [];
    var hist = L.historia && L.historia.texto;
    partes.push('<header class="titular"><h1>Nuestra <em>historia</em></h1>' + (vacio(hist) ? "" : "<p>" + esc(hist) + "</p>") + "</header>");

    if (!vacio(L.fotos)) {
      partes.push('<section aria-label="Fotos del local"><ul class="galeria">' + L.fotos.map(function (f) {
        return "<li>" + foto("img/local/" + f + ".jpg", nombreFoto(f) + " de " + L.nombre, { marcador: nombreFoto(f) }) + "</li>";
      }).join("") + "</ul></section>");
    }

    if (hayHorario()) {
      var hoy = DIAS[new Date().getDay()];
      partes.push(I.separador() + '<section id="horario" class="bloque-local"><h2>Horario</h2><dl class="horario">' +
        DIAS_ORDEN.map(function (d) {
          var t = L.horario[d];
          return '<div class="' + (d === hoy ? "hoy" : "") + '"><dt>' + esc(DIAS_NOMBRE[d]) + (d === hoy ? ' <span class="sr">(hoy)</span>' : "") +
            "</dt><dd>" + (vacio(t) ? "Cerrado" : esc("de " + tramosTexto(t))) + "</dd></div>";
        }).join("") + "</dl></section>");
    }

    var contacto = [];
    if (!vacio(L.direccion)) {
      contacto.push('<p class="dato">' + I.ui("mapa") + "<span>" + esc(L.direccion) + "</span></p>");
    }
    if (!vacio(L.mapsUrl)) {
      contacto.push('<a class="boton" href="' + esc(L.mapsUrl) + '" target="_blank" rel="noopener">' + I.ui("mapa") + "Cómo llegar</a>");
    }
    if (!vacio(L.telefono)) {
      contacto.push('<a class="boton boton-claro" href="tel:' + esc(String(L.telefono).replace(/[^\d+]/g, "")) + '">' + I.ui("telefono") + esc(L.telefono) + "</a>");
    }
    var ig = instagram();
    if (ig) {
      contacto.push('<a class="boton boton-claro" href="' + esc(ig.url) + '" target="_blank" rel="noopener">' + I.ui("instagram") + esc(ig.usuario) + "</a>");
    }
    var pastillas = [];
    if (L.wifi === true) pastillas.push("Wifi"); else if (L.wifi === false) pastillas.push("Sin wifi");
    if (L.terraza === true) pastillas.push("Terraza"); else if (L.terraza === false) pastillas.push("Sin terraza");
    if (pastillas.length) {
      contacto.push('<ul class="pastillas">' + pastillas.map(function (p) { return '<li class="pastilla pastilla-clara">' + esc(p) + "</li>"; }).join("") + "</ul>");
    }
    if (contacto.length) {
      partes.push(I.separador() + '<section class="bloque-local"><h2>Dónde <em>estamos</em></h2><div class="contacto">' + contacto.join("") + "</div></section>");
    }
    marco(partes.join(""));
  };

  PAGINAS.qr = function () {
    var ig = instagram();
    var urlLista = !/TU_USUARIO/.test(String(C.config.url || ""));
    app.innerHTML = '<main id="contenido" class="qr-pagina" tabindex="-1"><div class="qr-hoja">' +
      '<p class="qr-logo">' + logo() + "</p>" +
      '<p class="qr-lema">' + esc(C.local.lema) + "</p>" +
      I.separador() +
      (urlLista ? '<img class="qr-codigo" src="img/qr.svg" alt="Código QR de la carta digital" width="300" height="300" onerror="JANA.qrPendiente(this)">' : qrPendienteHtml()) +
      '<h1 class="qr-texto">Escaneja i mira <em>la nostra carta</em></h1>' +
      (ig ? '<p class="qr-ig">' + esc(ig.usuario) + "</p>" : "") +
      "</div>" +
      '<div class="qr-acciones">' + (urlLista ? '<button type="button" class="boton" id="imprimir">' + I.ui("imprimir") + "Imprimir</button>" : "") +
      '<a class="boton boton-claro" href="index.html">Volver a la carta</a></div></main>';
    var imprimir = document.getElementById("imprimir");
    if (imprimir) imprimir.addEventListener("click", function () { window.print(); });
  };

  function paginaSeccion(sec, i) {
    marco(
      '<header class="titular titular-seccion"><p class="titular-num" aria-hidden="true">' + num(i) + "</p>" +
      "<h1>" + titulo(sec) + "</h1>" + (vacio(sec.intro) ? "" : '<p class="titular-intro">' + esc(sec.intro) + "</p>") + "</header>" +
      (vacio(sec.bloques) ? rejillas(sec.platos, sec.ordenFijo) : bloques(sec))
    );
  }

  // Platos con foto en la rejilla de fichas; los que aún no tienen foto, después, en tarjetas de texto
  // (mismo orden relativo; la numeración sigue el orden en pantalla).
  function rejillas(platos, enOrden) {
    // enOrden (sección con ordenFijo: true): se respeta el orden de carta.js aunque se mezclen fichas con foto y
    // tarjetas de texto: cada tramo seguido del mismo tipo va en su rejilla, con la numeración seguida.
    if (enOrden) {
      var tramos = [];
      platos.forEach(function (p, k) {
        var t = tramos[tramos.length - 1];
        if (t && !!t.foto === !!p.webp) t.platos.push({ p: p, k: k });
        else tramos.push({ foto: !!p.webp, platos: [{ p: p, k: k }] });
      });
      return tramos.map(function (t, n) {
        var tras = n ? (t.foto ? " tras-texto" : " tras-fotos") : "";
        return t.foto
          ? '<div class="rejilla' + (t.platos.length % 3 === 0 ? " rejilla-3" : "") + tras + '">' + t.platos.map(function (x) { return ficha(x.p, x.k); }).join("") + "</div>"
          : '<div class="rejilla-texto' + tras + '">' + t.platos.map(function (x) { return fichaTexto(x.p, x.k); }).join("") + "</div>";
      }).join("");
    }
    var con = platos.filter(function (p) { return p.webp; });
    var sin = platos.filter(function (p) { return !p.webp; });
    var html = "";
    if (con.length) html += '<div class="rejilla' + (con.length % 3 === 0 ? " rejilla-3" : "") + '">' + con.map(ficha).join("") + "</div>";
    if (sin.length) html += '<div class="rejilla-texto' + (con.length ? " tras-fotos" : "") + '">' +
      sin.map(function (p, k) { return fichaTexto(p, con.length + k); }).join("") + "</div>";
    return html;
  }

  // Sección con bloques (Bebidas): cada bloque con su título, primero las fichas con foto y después
  // la lista compacta de los que no tienen (nombre a la izquierda, precio a la derecha) y su nota.
  function bloques(sec) {
    var n = 0;
    return sec.bloques.map(function (b) {
      var platos = sec.platos.filter(function (p) { return p.bloque === b.id; });
      var con = platos.filter(function (p) { return p.webp; });
      var sin = platos.filter(function (p) { return !p.webp; });
      var consultar = sin.some(function (p) { return p.alergenosPendientes; });
      var html = '<section class="bloque" aria-labelledby="bloque-' + esc(b.id) + '">' +
        '<h2 class="bloque-titulo" id="bloque-' + esc(b.id) + '">' + titulo(b) + "</h2>";
      if (con.length) html += '<div class="rejilla' + (con.length % 3 === 0 ? " rejilla-3" : "") + '">' +
        con.map(function (p) { return ficha(p, n++); }).join("") + "</div>";
      if (sin.length) html += '<ul class="lista-precios' + (con.length ? " tras-fotos" : "") + '">' + sin.map(linea).join("") + "</ul>";
      if (!vacio(b.nota) || consultar) html += '<p class="bloque-pie">' +
        (vacio(b.nota) ? "" : "<span>" + esc(b.nota) + "</span>") +
        (consultar ? '<span><span aria-hidden="true">* </span>' + esc(CONSULTA) + "</span>" : "") + "</p>";
      return html + "</section>";
    }).join("");
  }
  // Línea de la lista compacta. Alérgenos sin confirmar: asterisco y la nota al pie del bloque (nunca estimados).
  function linea(p) {
    return '<li class="linea" id="' + esc(p.id) + '"><div class="linea-cab"><h3>' + esc(p.nombre) +
      (p.alergenosPendientes ? '<span class="linea-aviso" aria-hidden="true">*</span><span class="sr"> (' + esc(CONSULTA.toLowerCase()) + ")</span>" : "") +
      '</h3><p class="linea-precio"><span class="sr">Precio: </span>' + precio(p.precio) + "</p></div>" +
      opciones(p) +
      (vacio(p.descripcion) ? "" : '<p class="linea-desc">' + esc(p.descripcion) + "</p>") +
      (p.alergenosPendientes ? "" : iconosAlergenos(p.alergenos)) + "</li>";
  }

  /* ---------- arranque ---------- */
  var idxSeccion = -1;
  C.secciones.forEach(function (s, i) { if (s.id === pagina) idxSeccion = i; });
  if (idxSeccion >= 0) paginaSeccion(C.secciones[idxSeccion], idxSeccion);
  else if (PAGINAS[pagina]) PAGINAS[pagina]();
})();
