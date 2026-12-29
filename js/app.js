/* Cafetería Jana · render de la carta
 * Cada HTML lleva <body data-page="..."> y un <div id="app">. Este archivo lo pinta todo
 * a partir de window.CARTA (data/carta.js) y window.ICONOS (js/iconos.js).
 */
(function () {
  "use strict";

  var C = window.CARTA;
  var I = window.ICONOS;
  var TX = window.TEXTOS;
  var app = document.getElementById("app");
  var pagina = document.body.getAttribute("data-page");
  if (!C || !I || !TX || !app) return;

  /* ---------- idioma (catalán por defecto, castellano, inglés) ---------- */
  // Todo texto de la carta es una cadena (igual en los tres idiomas) o {ca, es, en} (data/carta.js, t(...)); los textos
  // de la interfaz están en data/textos.js. El idioma elegido se recuerda en localStorage (con try/catch: puede no haber).
  var IDIOMAS = C.config.idiomas || ["ca", "es", "en"];
  var lang = IDIOMAS[0];
  try { var guardado = localStorage.getItem("jana-idioma"); if (IDIOMAS.indexOf(guardado) >= 0) lang = guardado; } catch (e) { /* sin localStorage: el de por defecto */ }
  function tr(v) {
    if (v && typeof v === "object" && !Array.isArray(v)) return v[lang] || v.es || "";
    return v == null ? "" : v;
  }
  // Texto de la interfaz (puede ser una función con datos); si falta en un idioma, el castellano.
  function X(clave) {
    var v = (TX[lang] || {})[clave];
    if (v === undefined) v = TX.es[clave];
    return typeof v === "function" ? v.apply(null, [].slice.call(arguments, 1)) : v;
  }

  var DIAS = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];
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
    if (p === null || p === undefined) return X("consultar");
    return p.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + C.config.moneda;
  }
  // Producto con varios tipos y su precio (variantes: Magdalenas «Normal 1,65 € · Integral 1,95 €»): texto plano.
  function precioTexto(p) {
    if (vacio(p.variantes)) return precio(p.precio);
    return p.variantes.map(function (v) { return tr(v.nombre) + " " + precio(v.precio); }).join(" · ");
  }
  function alergeno(id) {
    for (var i = 0; i < C.alergenos.length; i++) if (C.alergenos[i].id === id) return { id: id, nombre: tr(C.alergenos[i].nombre) };
    return { id: id, nombre: id };
  }
  // Logo (2026-12-11): vector negro de la marca (letras JANA con la taza), sin el lema de abajo. El nombre va en el alt.
  function logo(clase) {
    return '<img class="logo-img' + (clase ? " " + clase : "") + '" src="img/logo-jana.svg" alt="' + esc(C.local.nombre) + '" width="1136" height="639">';
  }
  function titulo(sec) { return esc(tr(sec.titulo)) + (tr(sec.cursiva) ? " <em>" + esc(tr(sec.cursiva)) + "</em>" : ""); }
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
      ' width="' + (extra.ancho || 1200) + '" height="' + (extra.alto || 900) + '" loading="' + (extra.ansioso ? "eager" : "lazy") + '"' + (extra.ansioso ? ' fetchpriority="high"' : "") + ' decoding="async"' +
       ' data-marcador="' + esc(extra.marcador != null ? extra.marcador : alt) + '"' +
      (extra.fallback ? ' data-fallback="' + esc(extra.fallback) + '"' : "") +
      ' onerror="JANA.sinFoto(this)">';
  }
  // Foto de un plato: WebP 600/1200 (cuadrada). Solo se llama con platos con foto nueva (p.webp): los demás
  // se pintan como tarjeta de texto (fichaTexto) y ya no hay JPG antiguos.
  // sizes: ficha a todo el ancho en móvil, media columna en tableta y ~360 px en ordenador.
  var SIZES_FICHA = "(min-width: 960px) 420px, (min-width: 600px) 50vw, 100vw";
  var SIZES_BOTON = "(min-width: 960px) 160px, 120px";
  // Foto COMPLETA en un rectángulo de esquinas redondeadas (sin recorte); --r = ancho / alto. Las bebidas con fondo transparente llevan crema detrás.
  function enMarco(html, p, completa) {
    var d = completa ? dimsGrande(p) : dims(p);
    return html ? '<span class="foto-marco' + (p && p.transparente ? " transparente" : "") + '" style="--r:' + (d[0] / d[1]).toFixed(4) + '">' + html + "</span>" : "";
  }
  // Tamaño (ancho, alto) de la foto grande de cada plato (data/fotos.js, lo genera npm run fotos-completas).
  var FOTOS = window.FOTOS || {};
  var GRANDES = window.FOTOS_GRANDES || {};
  function dimsGrande(p) { return GRANDES[p.id] || dims(p); }
  function dims(p) { return (p && FOTOS[p.id]) || [1200, 960]; }
  // Versión de las fotos (config.fotos en carta.js): cambia la URL cuando se rehacen las fotos, así el móvil no enseña
  // la que tenía guardada en caché con el mismo nombre de archivo.
  var V = C.config && C.config.fotos ? "?v=" + encodeURIComponent(C.config.fotos) : "";
  function fotoPlato(p, alt, extra) {
    extra = extra || {};
    if (!p.webp) return "";
    var base = "img/platos/" + p.id;
    if (extra.completa && !p.transparente) {   // la foto original completa (portada): un solo archivo de 1200 px
      var g = dimsGrande(p);
      extra.ancho = g[0]; extra.alto = g[1];
      return foto(base + "-completa-1200.webp" + V, alt, extra);
    }
    var d = dims(p);
    extra.srcset = base + "-600.webp" + V + " 600w, " + base + "-1200.webp" + V + " " + d[0] + "w";
    extra.ancho = d[0]; extra.alto = d[1];
    return foto(base + "-600.webp" + V, alt, extra);
  }
  function sinFoto(img) {
    var fb = img.getAttribute("data-fallback");
    if (fb) { img.removeAttribute("data-fallback"); img.src = fb; return; }
    var div = document.createElement("div");
    div.className = "foto-vacia " + img.className.replace(/\bfoto\b/, "").trim();
    if (img.alt) {
      div.setAttribute("role", "img");
      div.setAttribute("aria-label", img.alt + X("fotoProx"));
    } else {
      div.setAttribute("aria-hidden", "true");
    }
    var marcador = img.getAttribute("data-marcador");
    div.innerHTML = (marcador ? '<span aria-hidden="true">' + esc(marcador) + "</span>" : "");
    img.onerror = null;
    if (img.parentNode) img.parentNode.replaceChild(div, img);
  }
  // QR que falta (o con TU_USUARIO en config.url): aviso en su sitio y sin botón Imprimir,
  // para que nadie imprima un QR que lleve a un 404.
  function qrPendienteHtml() {
    return '<div class="qr-pendiente" role="status"><p>' + esc(X("qrPend")) + "</p><small>" + esc(X("qrPendSmall")) + "</small></div>";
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
    return tramos.map(function (t) { return t[0] + X("tramoA") + t[1]; }).join(X("tramoY"));
  }
  function hayHorario() {
    var h = C.local.horario;
    if (C.local.horarioPendiente || !h) return false;
    return DIAS_ORDEN.some(function (d) { return !vacio(h[d]); });
  }
  function horarioHoy() {
    if (!hayHorario()) return "";
    var h = C.local.horario, hoy = new Date().getDay();
    if (!vacio(h[DIAS[hoy]])) return X("abierto", X("de") + tramosTexto(h[DIAS[hoy]]));
    for (var i = 1; i < 7; i++) {
      var d = DIAS[(hoy + i) % 7];
      if (!vacio(h[d])) return X("cerradoHoy", i === 1 ? X("manana") : X("elDia", X("dias")[d]), h[d][0][0]);
    }
    return "";
  }

  /* ---------- piezas comunes ---------- */
  function navItems() {
    var items = C.secciones.map(function (s, i) {
      return { href: s.pagina, id: s.id, texto: tr(s.nav), num: num(i) };
    });
    items.push({ href: "alergenos.html", id: "alergenos", texto: X("navAlergenos"), aparte: true });
    // "El local" no sale en el menú mientras no haya fotos del local (decisión de la clienta, 2026-12-10).
    if (!vacio(C.local.fotos)) items.push({ href: "local.html", id: "local", texto: X("navLocal"), aparte: true });
    return items;
  }
  // Selector de idioma «CA · ES · EN» (en la cabecera; móvil y ordenador). Recuerda la elección y cambia <html lang>.
  function selectorIdioma() {
    return '<div class="idiomas" role="group" aria-label="' + esc(X("idiomaAria")) + '">' + IDIOMAS.map(function (l, k) {
      return (k ? '<span class="idiomas-sep" aria-hidden="true">·</span>' : "") +
        '<button type="button" class="idioma" data-idioma="' + l + '" lang="' + l + '" aria-label="' + esc(TX[l].enlaceIdioma[l]) + '"' +
        (l === lang ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">" + l.toUpperCase() + "</button>";
    }).join("") + "</div>";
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
      logo() + '</a><p class="cabecera-lema">' + esc(tr(C.local.lema)) + "</p>" + selectorIdioma() + "</div>" +
      I.separador() +
      '<nav aria-label="' + esc(X("navAria")) + '"><ul class="nav-lista">' + lis + "</ul></nav>" +
      (hoy ? '<div class="cabecera-horario"><p>' + esc(hoy) + '</p><a href="local.html#horario">' + esc(X("verHorario")) + '</a></div>' : "") +
      "</header>";
  }
  function pie() {
    return '<footer class="pie"><p>' + esc(X("pie")) + "</p>" +
      (pagina === "alergenos" ? "" : '<p><a href="alergenos.html">' + esc(X("pieTabla")) + "</a></p>") + "</footer>";
  }
  function marco(contenido) {
    app.innerHTML = '<div class="marco">' + cabecera() +
      '<div class="contenido"><main id="contenido" tabindex="-1">' + contenido + "</main>" + pie() + "</div></div>";
    centrarPestana();
    animar();
    zoom();
  }
  // Cambio de idioma: se guarda, se pone <html lang>, título y descripción, y se repinta la misma página (sin recargar ni
  // volver a animar las entradas). El foco vuelve al botón del idioma elegido.
  function cambiarIdioma(l) {
    if (l === lang || IDIOMAS.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem("jana-idioma", l); } catch (e) { /* sin localStorage: vale para esta visita */ }
    repintado = true;
    pintar();
    var b = app.querySelector('[data-idioma="' + l + '"]');
    if (b) b.focus({ preventScroll: true });
  }
  var repintado = false;
  app.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-idioma]");
    if (b) cambiarIdioma(b.getAttribute("data-idioma"));
  });
  // <html lang>, <title>, descripción y enlace «saltar» en el idioma elegido.
  function ponerIdioma(titulo, descripcion) {
    document.documentElement.lang = lang;
    if (titulo) document.title = titulo;
    var m = document.querySelector('meta[name="description"]');
    if (m && descripcion) m.setAttribute("content", descripcion);
    var sk = document.querySelector(".skip");
    if (sk) sk.textContent = X("salta");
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
    if (reducir || repintado || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("anima");
    var titulos = [].slice.call(app.querySelectorAll(".titular, .bloque-titulo, .indice-titulo, .visita"));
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
  var zoomListo = false;
  function zoom() {
    if (zoomListo || !app.querySelector("[data-zoom]")) return;   // al cambiar de idioma no se vuelve a montar
    zoomListo = true;
    var reducir = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
    var capa = document.createElement("div");
    capa.className = "zoom";
    capa.hidden = true;
    capa.setAttribute("role", "dialog");
    capa.setAttribute("aria-modal", "true");
    capa.innerHTML = '<div class="zoom-velo"></div><button class="zoom-cerrar" type="button">' + I.ui("cerrar") + "</button>" +
      '<figure class="zoom-figura">' + enMarco('<img class="zoom-foto" alt="" width="1200" height="960" decoding="async">') +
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
      // La foto ORIGINAL COMPLETA (sin el recorte 4:3 de la ficha); en las bebidas, su WebP con el vaso entero. Hasta que carga, el
      // marco ya tiene su proporción real (crema suave).
      img.src = "img/platos/" + p.id + (p.transparente ? "-1200.webp" : "-completa-1200.webp") + V;
      img.alt = tr(p.alt) || tr(p.nombre);
      var dm = dimsGrande(p), mz = img.parentNode;
      img.width = dm[0]; img.height = dm[1];
      mz.style.setProperty("--r", (dm[0] / dm[1]).toFixed(4));
      figura.style.setProperty("--r", (dm[0] / dm[1]).toFixed(4));
      mz.classList.toggle("transparente", !!p.transparente);
      cerrarBtn.setAttribute("aria-label", X("cerrarFoto"));
      capa.setAttribute("aria-label", X("fotoDe", tr(p.nombre)));
      capa.querySelector(".zoom-nombre").textContent = tr(p.nombre);
      capa.querySelector(".zoom-precio").textContent = precioTexto(p);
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
  function consulta() { return X("consulta"); }
  // Nombre de una opción, sea texto suelto o { nombre, alergenos | total }.
  function nom(o) { return o && o.nombre !== undefined ? o.nombre : o; }
  // Tipos, rellenos y sabores que añaden alérgenos a los del plato.
  function tiposConAlergenos(p) {
    var todos = (p.variantes || []).concat(p.opciones || []);
    (p.grupos || []).forEach(function (g) { todos = todos.concat(g.opciones); });
    return todos.filter(function (o) { return o && !vacio(o.alergenos); });
  }
  // «Contiene al menos:» (solo lo seguro; la lista no es completa). La nota de «otros alérgenos y trazas» la pone quien llama.
  function contiene(p) {
    var tipos = tiposConAlergenos(p);
    if (vacio(p.alergenos) && !tipos.length) return "";
    return '<div class="contiene"><p class="contiene-titulo">' + esc(X("contieneAlMenos")) + "</p>" + iconosAlergenos(p.alergenos) +
      (tipos.length ? '<ul class="contiene-tipos">' + tipos.map(function (o) {
        return "<li><span>" + esc(tr(o.nombre)) + ":</span>" + iconosAlergenos(o.alergenos) + "</li>";
      }).join("") + "</ul>" : "") + "</div>";
  }
  function alergenosFicha(p) {
    return '<div class="alergenos">' + contiene(p) + '<p class="alergenos-consulta">' + esc(consulta()) + "</p></div>";
  }
  function iconosAlergenos(ids) {
    if (vacio(ids)) return "";
    return '<ul class="ficha-alergenos" aria-label="' + esc(X("alergenosAria")) + '">' + ids.map(function (id) {
      var a = alergeno(id);
      return '<li title="' + esc(a.nombre) + '">' + I.alergeno(id) + "<span>" + esc(a.nombre) + "</span></li>";
    }).join("") + "</ul>";
  }
  // Ficha con foto nueva (webp): foto completa; nombre y precio en la misma línea, como en la tarjeta de texto.
  function ficha(p, i) {
    return '<article class="ficha" id="' + esc(p.id) + '">' +
      // La foto es un botón: al tocarla (o la ficha) se abre en grande (zoom(), abajo).
      '<figure class="ficha-foto"><button class="foto-boton" type="button" data-zoom="' + esc(p.id) + '" aria-label="' + esc(X("verFoto", tr(p.nombre))) + '">' +
      enMarco(fotoPlato(p, tr(p.alt) || tr(p.nombre), { sizes: SIZES_FICHA, marcador: tr(p.nombre) }), p) + "</button></figure>" +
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
    return '<div class="ficha-titulo"><h2>' + esc(tr(p.nombre)) + "</h2>" + precioHtml(p, "ficha-precio") + "</div>";
  }
  // Precio en texto; con variantes (Magdalenas), una línea por tipo con su nombre («Normal 1,65 € / Integral 1,95 €»).
  function precioHtml(p, clase) {
    if (vacio(p.variantes)) return '<p class="' + clase + '"><span class="sr">' + esc(X("precio")) + "</span>" + precio(p.precio) + "</p>";
    return '<div class="' + clase + ' precio-variantes' + (p.variantes.length > 3 || p.variantes.some(function (v) { return tr(v.nombre).length > 22; }) ? " precio-lista" : "") + '"><span class="sr">' + esc(X("precio")) + "</span>" + p.variantes.map(function (v) {
      return '<p><span class="variante-nombre">' + esc(tr(v.nombre)) + (v.detalle ? '<small class="variante-detalle">' + esc(tr(v.detalle)) + "</small>" : "") + '</span> <span class="variante-precio">' + precio(v.precio) + "</span></p>";
    }).join("") + "</div>";
  }
  // Opciones o sabores: etiquetas pequeñas bajo el nombre, siempre visibles ("Nutella · Pistacho").
  function opciones(p) {
    if (!vacio(p.grupos)) return p.grupos.map(opciones).join("");   // varios grupos de etiquetas (Lattes / Frappés)
    if (vacio(p.opciones)) return "";
    var titulo = vacio(p.opcionesTitulo) ? '<span class="sr">' + esc(X("opciones")) + "</span>" : '<span class="opciones-titulo">' + esc(tr(p.opcionesTitulo)) + "</span>";
    var conPrecio = p.opciones.some(function (o) { return o && o.total !== undefined && o.nombre !== undefined; });
    if (conPrecio) {
      // Extras con precio (Msemen, Harcha): lista a todo el ancho, nombre a la izquierda y precio TOTAL (pan + extra) a la derecha,
      // con la misma letra de precio que el del producto. Una opción { nombre, total } lleva precio; sin total = sin recargo.
      return '<div class="opciones opciones-precios">' + titulo + "<ul>" + p.opciones.map(function (o) {
        var extra = o && o.total !== undefined && o.nombre !== undefined;
        return "<li><span>" + esc(tr(nom(o))) + "</span>" + (extra ? '<span class="opcion-total">' + precio(o.total) + "</span>" : "") + "</li>";
      }).join("") + "</ul></div>";
    }
    return '<p class="opciones">' + titulo +
      p.opciones.map(function (o) { return '<span class="opcion">' + esc(tr(nom(o))) + "</span>"; }).join("") + "</p>";
  }
  function cuerpoFicha(p) {
    var inc = vacio(p.incluye) ? "" :
      '<div class="incluye"><h3>' + esc(X("incluye")) + "</h3><ul>" + p.incluye.map(function (x) {
        return "<li>" + I.ui("check") + "<span>" + esc(tr(x)) + "</span></li>";
      }).join("") + "</ul></div>";
    return (vacio(p.explica) ? "" : '<p class="ficha-explica">' + esc(tr(p.explica)) + "</p>") +
      (vacio(p.descripcion) ? "" : '<p class="ficha-desc">' + esc(tr(p.descripcion)) + "</p>") +
      inc +
      (vacio(p.bebida) || !vacio(p.opciones) ? "" : '<p class="pastilla">' + I.ui("taza") + esc(X("incluyeBebida")) + esc(tr(p.bebida)) + "</p>") +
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
        (p ? '<span class="boton-seccion-foto">' + enMarco(fotoPlato(p, "", { marcador: tr(p.nombre), sizes: SIZES_BOTON }), p) + "</span>"
           : '<span class="boton-seccion-foto sin-foto" aria-hidden="true">' + "<span>" + num(i) + "</span></span>") +
        '<span class="boton-seccion-texto"><span class="boton-seccion-num" aria-hidden="true">' + num(i) + "</span>" +
        '<span class="boton-seccion-titulo">' + titulo(s) + "</span>" +
        '<span class="boton-seccion-cuenta">' + n + " " + X(s.id === "bebidas" ? (n === 1 ? "bebida" : "bebidas") : (n === 1 ? "plato" : "platos")) + "</span></span>" +
        I.ui("flecha", "boton-seccion-flecha") + "</a></li>";
    }).join("");
    marco(
      '<section class="hero">' +
        '<div class="hero-texto"><h1>' + logo() + '</h1><p class="hero-lema">' + esc(tr(C.local.lema)) + "</p>" +
        (hoy ? '<p class="pastilla">' + I.ui("reloj") + esc(hoy) + "</p>" : "") +
        '<div class="hero-acciones">' +
          (primera ? '<a class="boton" href="' + primera.pagina + '">' + esc(X("verCarta")) + I.ui("flecha") + "</a>" : "") +
          '<a class="boton boton-claro" href="alergenos.html">' + esc(X("navAlergenos")) + "</a>" +
        "</div></div>" +
        (portada ? '<div class="hero-foto">' +
          enMarco(fotoPlato(portada, tr(portada.alt) || tr(portada.nombre), { marcador: "", ansioso: true, completa: true, sizes: "(min-width: 960px) 44rem, 100vw" }), portada, true) +
        "</div>" : "") +
      "</section>" +
      '<section class="indice" aria-labelledby="indice-titulo"><h2 id="indice-titulo" class="indice-titulo">' + X("nuestraCartaH") + "</h2>" +
      '<ul class="secciones">' + botones + "</ul></section>" +
      '<div class="destacados">' +
        '<a class="destacado" href="alergenos.html"><span>' + esc(X("navAlergenos")) + "<small>" + esc(C.config.alergenosCompletos ? X("filtra") : X("pendientes")) + '</small></span>' + I.ui("flecha") + "</a>" +
        (vacio(C.local.fotos) ? "" :   // sin fotos del local, "El local" no se enseña (como en el menú)
          '<a class="destacado" href="local.html"><span>' + esc(X("navLocal")) + "<small>" + esc(resumenLocal()) + "</small></span>" + I.ui("flecha") + "</a>") +
      "</div>" +
      visita()
    );
    avisosConsola();
  };

  // Sección «Vine a visitar-nos» del inicio: horario, dirección, contacto e Instagram en cuatro bloques cortos con icono.
  function visita() {
    var L = C.local, V = L.visita;
    if (!V) return "";
    var tel = String(L.telefono || "").replace(/[^\d+]/g, ""), ig = instagram();
    var bloque = function (icono, titulo, cuerpo) {
      return '<div class="visita-bloque"><span class="visita-icono" aria-hidden="true">' + I.ui(icono) + "</span>" +
        '<h3 class="visita-etiqueta">' + esc(tr(titulo)) + "</h3>" + cuerpo + "</div>";
    };
    var horas = '<dl class="visita-horas">' + V.horario.map(function (h) {
      return "<div><dt>" + esc(tr(h.dias)) + "</dt><dd>" + (h.cerrado ? esc(tr(h.cerrado)) : esc(h.horas)) + "</dd></div>";
    }).join("") + "</dl>";
    var donde = '<p class="visita-dato">' + V.direccion.map(esc).join("<br>") + "</p>" +
      (vacio(L.mapsUrl) ? "" : '<a class="visita-enlace" href="' + esc(L.mapsUrl) + '" target="_blank" rel="noopener">' + esc(X("llegar")) + "</a>");
    var contacto = '<p class="visita-dato"><span class="visita-pequeno">' + esc(tr(V.telefonoT)) + '</span><br><a href="tel:' + esc(tel) + '">' + esc(L.telefono) + "</a></p>" +
      '<a class="visita-enlace" href="https://wa.me/' + esc(tel.replace(/^\+/, "")) + '" target="_blank" rel="noopener">WhatsApp</a>';
    var insta = ig ? '<p class="visita-dato"><a href="' + esc(ig.url) + '" target="_blank" rel="noopener">' + esc(ig.usuario) + "</a></p>" : "";
    return '<section class="visita" aria-labelledby="visita-titulo">' +
      '<div class="visita-cab"><h2 id="visita-titulo" class="visita-titulo">' + esc(tr(V.titulo)) + '</h2><p class="visita-lema">' + esc(tr(V.lema)) + "</p></div>" +
      I.separador() +
      '<div class="visita-rejilla">' +
        bloque("reloj", V.horarioT, horas) + bloque("mapa", V.dondeT, donde) + bloque("telefono", V.contactoT, contacto) +
        (ig ? bloque("instagram", V.instagramT, insta) : "") +
      "</div>" +
      '<p class="visita-firma">' + esc(tr(V.firma)) + "</p></section>";
  }

  // Subtítulo de "El local" según los datos que existan (no promete horario ni contacto vacíos).
  function resumenLocal() {
    var L = C.local, partes = [X("hist")];
    if (!vacio(L.fotos)) partes.push(X("fotos"));
    if (hayHorario()) partes.push(X("horario"));
    if (!vacio(L.direccion) || !vacio(L.telefono) || !vacio(L.mapsUrl) || instagram()) partes.push(X("contacto"));
    return partes.length === 1 ? partes[0] : partes.slice(0, -1).join(", ") + X("y") + partes[partes.length - 1];
  }

  function avisosConsola() {
    var pend = [], rev = [];
    todosLosPlatos().forEach(function (x) {
      if (x.plato.pendiente) pend.push(tr(x.plato.nombre) + " (" + precioTexto(x.plato) + ")");
      if (x.plato.revisar) rev.push(tr(x.plato.nombre));
    });
    if (pend.length && window.console) console.warn("[Jana] Precios pendientes de confirmar (" + pend.length + "): " + pend.join(", "));
    if (rev.length && window.console) console.warn("[Jana] Alérgenos por revisar con cocina (" + rev.length + "): " + rev.join(", "));
  }

  PAGINAS.alergenos = function () {
    var chips = C.alergenos.map(function (a) {
      return '<li><button type="button" class="chip" aria-pressed="false" data-id="' + esc(a.id) + '">' +
        I.alergeno(a.id) + "<span>" + esc(tr(a.nombre)) + "</span></button></li>";
    }).join("");

    var cabeza = '<tr><th scope="col" class="col-plato">' + esc(X("alPlato")) + "</th>" + C.alergenos.map(function (a) {
      return '<th scope="col" class="col-alergeno" title="' + esc(tr(a.nombre)) + '">' +
        '<span class="col-nombre">' + esc(tr(a.nombre)) + "</span>" + I.alergeno(a.id) + "</th>";
    }).join("") + "</tr>";
    var cuerpo = C.secciones.map(function (s) {
      return '<tbody><tr class="fila-seccion"><th scope="colgroup" colspan="' + (C.alergenos.length + 1) + '">' + titulo(s) + "</th></tr>" +
        s.platos.map(function (p) {
          var fila = '<tr data-alergenos="' + esc(p.alergenos.join(" ")) + '"' + (p.alergenosPendientes ? ' data-consultar=""' : "") +
            '><th scope="row">' + esc(tr(p.nombre)) + '<span class="estado" aria-live="off"></span></th>';
          if (p.alergenosPendientes) return fila + '<td class="consultar" colspan="' + C.alergenos.length + '">' + esc(consulta()) + "</td></tr>";
          return fila +
            C.alergenos.map(function (a) {
              var si = p.alergenos.indexOf(a.id) >= 0;
              return si ? '<td class="si" data-id="' + esc(a.id) + '">' + I.alergeno(a.id) + '<span class="sr">' + esc(X("alSrContiene") + tr(a.nombre).toLowerCase()) + "</span></td>"
                        : '<td><span class="sr">' + esc(X("alSrNo")) + "</span></td>";
            }).join("") + "</tr>";
        }).join("") + "</tbody>";
    }).join("");

    var lista = C.secciones.map(function (s) {
      return '<section class="grupo-alergenos"><h2>' + titulo(s) + "</h2><ul>" + s.platos.map(function (p) {
        return '<li class="plato-alergenos" data-alergenos="' + esc(p.alergenos.join(" ")) + '"' + (p.alergenosPendientes ? ' data-consultar=""' : "") +
          '><div class="plato-alergenos-cab"><h3>' + esc(tr(p.nombre)) + '</h3><span class="estado"></span></div>' +
          (!C.config.alergenosCompletos ? alergenosFicha(p) :
            vacio(p.alergenos) ? '<p class="sin-alergenos">' + esc(X("alSin")) + "</p>" : iconosAlergenos(p.alergenos)) + "</li>";
      }).join("") + "</ul></section>";
    }).join("");

    // Mientras la lista de alérgenos no esté completa y firmada (config.alergenosCompletos), el filtro no puede decir
    // nada útil (todo saldría «Consulta al personal») y la tabla serían 14 columnas vacías: solo se pinta la lista
    // por secciones con el aviso. En cuanto un plato tenga alérgenos confirmados, vuelven el filtro y la tabla.
    if (!C.config.alergenosCompletos) {   // datos parciales: un filtro diría «Apto» de lo que no se sabe
      marco(
        '<header class="titular"><h1>' + X("alTituloH") + "</h1><p>" + esc(X("alPendientes")) + "</p></header>" +
        '<div class="lista-alergenos lista-sola">' + lista + "</div>"
      );
      return;
    }
    marco(
      '<header class="titular"><h1>' + X("alTituloH") + "</h1><p>" + esc(X("alFiltro")) + "</p></header>" +
      '<section class="filtro" aria-labelledby="filtro-titulo"><h2 id="filtro-titulo">' + esc(X("alNoPuedo")) + "</h2>" +
      '<ul class="chips">' + chips + "</ul>" +
      '<div class="filtro-pie"><p class="resumen" role="status"></p>' +
      '<button type="button" class="boton-borrar" hidden>' + esc(X("alBorrar")) + "</button></div></section>" +
      '<div class="tabla-scroll"><table class="tabla-alergenos"><caption class="sr">' + esc(X("alTabla")) + "</caption>" +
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
          estado.textContent = seleccion.length ? X("alConsultaPers") : "";
          return;
        }
        el.classList.toggle("no-apto", seleccion.length > 0 && tiene.length > 0);
        el.classList.toggle("apto", seleccion.length > 0 && tiene.length === 0);
        estado.textContent = !seleccion.length ? "" :
          tiene.length ? X("alContiene") + tiene.map(function (id) { return alergeno(id).nombre.toLowerCase(); }).join(", ") : X("alApto");
        if (el.tagName === "LI" && !tiene.length) aptos++;
      });
      app.querySelectorAll(".tabla-alergenos td[data-id]").forEach(function (td) {
        td.classList.toggle("marcado", seleccion.indexOf(td.getAttribute("data-id")) >= 0);
      });
      app.querySelectorAll(".col-alergeno").forEach(function (th, i) {
        th.classList.toggle("marcado", seleccion.indexOf(C.alergenos[i].id) >= 0);
      });
      // Mientras ningún plato tenga los alérgenos confirmados no se cuenta "0 de N aptos": se remite al personal.
      resumen.textContent = !seleccion.length ? X("alVarios") :
        confirmados ? X("alAptos", aptos, total) : X("alResPend");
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
    partes.push('<header class="titular"><h1>' + X("histH") + "</h1>" + (vacio(hist) ? "" : "<p>" + esc(tr(hist)) + "</p>") + "</header>");

    if (!vacio(L.fotos)) {
      partes.push('<section aria-label="' + esc(X("fotosLocal")) + '"><ul class="galeria">' + L.fotos.map(function (f) {
        return "<li>" + foto("img/local/" + f + ".jpg", X("fotoLocalDe", nombreFoto(f), L.nombre), { marcador: nombreFoto(f) }) + "</li>";
      }).join("") + "</ul></section>");
    }

    if (hayHorario()) {
      var hoy = DIAS[new Date().getDay()];
      partes.push(I.separador() + '<section id="horario" class="bloque-local"><h2>' + esc(X("horarioT")) + '</h2><dl class="horario">' +
        DIAS_ORDEN.map(function (d) {
          var t = L.horario[d];
          return '<div class="' + (d === hoy ? "hoy" : "") + '"><dt>' + esc(X("dias")[d]) + (d === hoy ? ' <span class="sr">' + esc(X("hoy")) + "</span>" : "") +
            "</dt><dd>" + (vacio(t) ? esc(X("cerrado")) : esc(X("de") + tramosTexto(t))) + "</dd></div>";
        }).join("") + "</dl></section>");
    }

    var contacto = [];
    if (!vacio(L.direccion)) {
      contacto.push('<p class="dato">' + I.ui("mapa") + "<span>" + esc(L.direccion) + "</span></p>");
    }
    if (!vacio(L.mapsUrl)) {
      contacto.push('<a class="boton" href="' + esc(L.mapsUrl) + '" target="_blank" rel="noopener">' + I.ui("mapa") + esc(X("llegar")) + "</a>");
    }
    if (!vacio(L.telefono)) {
      contacto.push('<a class="boton boton-claro" href="tel:' + esc(String(L.telefono).replace(/[^\d+]/g, "")) + '">' + I.ui("telefono") + esc(L.telefono) + "</a>");
    }
    var ig = instagram();
    if (ig) {
      contacto.push('<a class="boton boton-claro" href="' + esc(ig.url) + '" target="_blank" rel="noopener">' + I.ui("instagram") + esc(ig.usuario) + "</a>");
    }
    var pastillas = [];
    if (L.wifi === true) pastillas.push(X("wifi")); else if (L.wifi === false) pastillas.push(X("sinWifi"));
    if (L.terraza === true) pastillas.push(X("terraza")); else if (L.terraza === false) pastillas.push(X("sinTerraza"));
    if (pastillas.length) {
      contacto.push('<ul class="pastillas">' + pastillas.map(function (p) { return '<li class="pastilla pastilla-clara">' + esc(p) + "</li>"; }).join("") + "</ul>");
    }
    if (contacto.length) {
      partes.push(I.separador() + '<section class="bloque-local"><h2>' + X("dondeH") + '</h2><div class="contacto">' + contacto.join("") + "</div></section>");
    }
    marco(partes.join(""));
  };

  PAGINAS.qr = function () {
    var ig = instagram();
    var urlLista = !/TU_USUARIO/.test(String(C.config.url || ""));
    app.innerHTML = '<main id="contenido" class="qr-pagina" tabindex="-1"><div class="qr-hoja">' +
      '<p class="qr-logo">' + logo() + "</p>" +
      '<p class="qr-lema">' + esc(tr(C.local.lema)) + "</p>" +
      I.separador() +
      (urlLista ? '<img class="qr-codigo" src="img/qr.svg" alt="' + esc(X("qrAlt")) + '" width="300" height="300" onerror="JANA.qrPendiente(this)">' : qrPendienteHtml()) +
      '<h1 class="qr-texto">' + X("qrTextoH") + "</h1>" +
      (ig ? '<p class="qr-ig">' + esc(ig.usuario) + "</p>" : "") +
      "</div>" +
      '<div class="qr-acciones">' + (urlLista ? '<button type="button" class="boton" id="imprimir">' + I.ui("imprimir") + esc(X("imprimir")) + "</button>" : "") +
      '<a class="boton boton-claro" href="index.html">' + esc(X("volver")) + "</a></div></main>";
    var imprimir = document.getElementById("imprimir");
    if (imprimir) imprimir.addEventListener("click", function () { window.print(); });
  };

  function paginaSeccion(sec, i) {
    marco(
      '<header class="titular titular-seccion"><p class="titular-num" aria-hidden="true">' + num(i) + "</p>" +
      "<h1>" + titulo(sec) + "</h1>" + (vacio(sec.intro) ? "" : '<p class="titular-intro">' + esc(tr(sec.intro)) + "</p>") + "</header>" +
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
      var consultar = sin.length > 0;
      var html = '<section class="bloque" aria-labelledby="bloque-' + esc(b.id) + '">' +
        '<h2 class="bloque-titulo" id="bloque-' + esc(b.id) + '">' + titulo(b) + "</h2>";
      if (con.length) html += '<div class="rejilla' + (con.length % 3 === 0 ? " rejilla-3" : "") + '">' +
        con.map(function (p) { return ficha(p, n++); }).join("") + "</div>";
      if (sin.length) html += '<ul class="lista-precios' + (con.length ? " tras-fotos" : "") + '">' + sin.map(linea).join("") + "</ul>";
      if (!vacio(b.nota) || consultar) html += '<p class="bloque-pie">' +
        (vacio(b.nota) ? "" : "<span>" + esc(tr(b.nota)) + "</span>") +
        (consultar ? '<span><span aria-hidden="true">* </span>' + esc(consulta()) + "</span>" : "") + "</p>";
      return html + "</section>";
    }).join("");
  }
  // Línea de la lista compacta: «Contiene al menos» en la línea; asterisco y la nota de trazas al pie del bloque.
  function linea(p) {
    return '<li class="linea" id="' + esc(p.id) + '"><div class="linea-cab"><h3>' + esc(tr(p.nombre)) +
      '<span class="linea-aviso" aria-hidden="true">*</span><span class="sr"> (' + esc(consulta()) + ")</span>" +
      "</h3>" + precioHtml(p, "linea-precio") + "</div>" +
      opciones(p) +
      (vacio(p.descripcion) ? "" : '<p class="linea-desc">' + esc(tr(p.descripcion)) + "</p>") +
      contiene(p) + "</li>";
  }

  /* ---------- arranque ---------- */
  var idxSeccion = -1;
  C.secciones.forEach(function (s, i) { if (s.id === pagina) idxSeccion = i; });
  // Pinta la página en el idioma actual (la primera vez y cada vez que se cambia de idioma).
  function pintar() {
    var meta = PAGINAS_META[pagina] ? X("paginas")[pagina] : null, sec = idxSeccion >= 0 ? C.secciones[idxSeccion] : null;
    ponerIdioma(sec ? tr(sec.nav) + " · " + C.local.nombre : meta && meta.t, sec ? tr(sec.meta) : meta && meta.d);
    if (sec) paginaSeccion(sec, idxSeccion);
    else if (PAGINAS[pagina]) PAGINAS[pagina]();
  }
  var PAGINAS_META = { inicio: 1, alergenos: 1, local: 1, qr: 1 };
  pintar();
})();
