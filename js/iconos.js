/* Cafetería Jana · iconos SVG (trazo con currentColor, viewBox 24×24) */
(function () {
  "use strict";

  // Interior de cada icono de alérgeno; se envuelve en <svg> con svg().
  var ALERGENOS = {
    gluten:
      '<path d="M12 21V8"/><path d="M12 8c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 2 3.5 4zM12 8c2.5 0 3.5-2 3.5-4-2.5 0-3.5 2-3.5 4z"/>' +
      '<path d="M12 13c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 2 3.5 4zM12 13c2.5 0 3.5-2 3.5-4-2.5 0-3.5 2-3.5 4z"/>' +
      '<path d="M12 18c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 2 3.5 4zM12 18c2.5 0 3.5-2 3.5-4-2.5 0-3.5 2-3.5 4z"/>',
    crustaceos:
      '<path d="M5 9c0 6 4 10 10 10 2 0 4-1 4-3 0-3-4-3-6-5s-2-5-5-5c-2 0-3 1-3 3z"/><path d="M8 5 6 2M10 6l1-3"/><path d="M11 12l-3 3M14 14l-2 3"/>',
    huevo:
      '<path d="M12 3c-3.6 0-6.5 5.4-6.5 10a6.5 6.5 0 0 0 13 0C18.5 8.4 15.6 3 12 3z"/>',
    pescado:
      '<path d="M3 12c3-5 9-6 13-2l5-3v10l-5-3c-4 4-10 3-13-2z"/><circle cx="8" cy="11" r="0.9" fill="currentColor"/>',
    cacahuetes:
      '<path d="M12 3c-2.8 0-4.5 2-4.5 4.4 0 1.8 1 2.6 1 4.6s-1.5 2.6-1.5 4.6C7 19 9.2 21 12 21s5-2 5-4.4c0-2-1.5-2.6-1.5-4.6s1-2.8 1-4.6C16.5 5 14.8 3 12 3z"/><path d="M10 7h.01M14 9h.01M10 16h.01M14 17h.01"/>',
    soja:
      '<path d="M4 18C6 9 12 5 20 5c-1 8-6 14-16 13z"/><circle cx="9" cy="14" r="1.6"/><circle cx="12.5" cy="10.5" r="1.6"/><circle cx="16" cy="7.5" r="1.4"/>',
    lacteos:
      '<path d="M9 3h6M9.5 3v3L7 9.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9.5L14.5 6V3"/><path d="M7 13h10"/>',
    "frutos-cascara":
      '<path d="M5 10c0-3 3-5 7-5s7 2 7 5z"/><path d="M12 5V3"/><path d="M6 10c0 6 3 10 6 11 3-1 6-5 6-11"/>',
    apio:
      '<path d="M9 21V10M12 21V8M15 21V10"/><path d="M9 10c-3 0-4-3-3-5 2 0 3 2 3 5zM15 10c3 0 4-3 3-5-2 0-3 2-3 5zM12 8c-1.5-2-1.5-4 0-5 1.5 1 1.5 3 0 5z"/>',
    mostaza:
      '<path d="M9 3h6v3H9z"/><path d="M8 6h8l1 3v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9z"/><path d="M7 12h10"/>',
    sesamo:
      '<ellipse cx="8" cy="8" rx="1.6" ry="2.6" transform="rotate(-30 8 8)"/><ellipse cx="16" cy="8" rx="1.6" ry="2.6" transform="rotate(30 16 8)"/>' +
      '<ellipse cx="12" cy="13" rx="1.6" ry="2.6"/><ellipse cx="7" cy="17" rx="1.6" ry="2.6" transform="rotate(30 7 17)"/><ellipse cx="17" cy="17" rx="1.6" ry="2.6" transform="rotate(-30 17 17)"/>',
    sulfitos:
      '<path d="M7 3h10l-.5 6a4.5 4.5 0 0 1-9 0z"/><path d="M12 13.5V20M8.5 21h7"/><path d="M7.4 7h9.2"/>',
    altramuces:
      '<circle cx="7.5" cy="9" r="3"/><circle cx="16.5" cy="9" r="3"/><circle cx="12" cy="16" r="3"/>',
    moluscos:
      '<path d="M12 4 3.5 11c0 5 3.8 8 8.5 8s8.5-3 8.5-8z"/><path d="M12 4v15M12 4 7.5 18M12 4l4.5 14"/>'
  };

  var UI = {
    check: '<path d="M5 12.5 10 17 19 7"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    mapa: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    telefono: '<path d="M6 3h3l1.5 4.5-2 1.3a11 11 0 0 0 6.7 6.7l1.3-2L21 15v3a2 2 0 0 1-2 2A17 17 0 0 1 4 5a2 2 0 0 1 2-2z"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.8" fill="currentColor"/>',
    reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    taza: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5c-.8 1 .8 2 0 3M12.5 3.5c-.8 1 .8 2 0 3"/>',
    imprimir: '<path d="M7 9V3h10v6"/><rect x="3.5" y="9" width="17" height="8" rx="1.5"/><path d="M7 14h10v7H7z"/>'
  };

  function svg(interior, clase) {
    return '<svg class="icono ' + (clase || "") + '" viewBox="0 0 24 24" width="24" height="24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      interior + "</svg>";
  }

  // Arco morisco (de herradura apuntado) que enmarca las fotos de platos: una sola línea dorada fina y la foto recortada
  // con la misma forma. Coordenadas en una caja de 125 × 100 (= la foto 5:4): jambas rectas a 2 del borde, herradura
  // (lo más ancho, a 40 de alto, toca el borde), hombros llenos (que corten poco el plato) y punta en el centro de arriba. Abierto por abajo.
  // scripts/fotos-v1.py lee ARCO_D de aquí para comprobar que el arco no corta el producto: cambiarlo aquí y volver a
  // pasar fotos-v1 + procesar-fotos.
  var ARCO_D = "M2 100L2 58C2 53 0 49 0 40C0 14 14 6 46 4.5C55 4 59.5 2.5 62.5 0C65.5 2.5 70 4 79 4.5C111 6 125 14 125 40C125 49 123 53 123 58L123 100";
  // Marco dorado doble (2026-12-11): línea exterior gruesa y otra interior fina, las dos cerradas por abajo con la base
  // (Z). Grosor fijo aunque se escale (non-scaling-stroke); la separación la da el CSS (.arco-linea-ext más grande).
  function arcoLinea() {
    var linea = function (clase) {
      return '<svg class="arco-linea ' + clase + '" viewBox="0 0 125 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
        '<path d="' + ARCO_D + 'Z" fill="none" vector-effect="non-scaling-stroke"/></svg>';
    };
    return linea("arco-linea-ext") + linea("arco-linea-int");
  }
  // Recorte de la foto (una vez por página): clipPath en unidades de la caja de la foto (0-1), cerrado por abajo.
  function arcoRecorte() {
    return '<svg class="arco-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' +
      '<clipPath id="arco-recorte" clipPathUnits="objectBoundingBox"><path transform="scale(0.008 0.01)" d="' + ARCO_D + 'Z"/></clipPath>' +
      "</defs></svg>";
  }

  // Arco de marca para fotos ausentes (mismo arco morisco, solo la línea).
  function arco() {
    return '<svg class="arco" viewBox="0 0 125 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path d="' + ARCO_D + 'Z" fill="none" stroke="var(--dorado)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
  }

  // Separador: línea dorada con rombo central.
  function separador() {
    return '<div class="separador" aria-hidden="true"><span></span>' +
      '<svg viewBox="0 0 12 12" width="12" height="12"><path d="M6 1 11 6 6 11 1 6z" fill="var(--dorado)"/></svg><span></span></div>';
  }

  window.ICONOS = {
    alergeno: function (id, clase) { return ALERGENOS[id] ? svg(ALERGENOS[id], "icono-alergeno " + (clase || "")) : ""; },
    ui: function (id, clase) { return svg(UI[id], clase); },
    existe: function (id) { return Object.prototype.hasOwnProperty.call(ALERGENOS, id); },
    arco: arco,
    arcoLinea: arcoLinea,
    arcoRecorte: arcoRecorte,
    separador: separador
  };
})();
