/*
 * Cafetería Jana · contenido de la carta
 * ---------------------------------------------------------------
 * Este es el ÚNICO archivo que hay que tocar para cambiar la carta.
 *
 * - Plato: id (minúsculas-con-guiones, igual que su foto img/platos/<id>.jpg),
 *   nombre, precio (número, con punto: 5.95) y alergenos (lista de ids de abajo).
 *   Opcionales: explica (qué es, en una línea; panes), descripcion, incluye (lista),
 *   bebida (texto), pendiente, revisar.
 * - pendiente: true  → precio orientativo; al cliente se le muestra igual,
 *   solo sale un aviso en la consola del navegador en index.html.
 * - revisar: true    → alérgenos estimados por ingredientes; confirmar con cocina.
 * - Campos del local vacíos ("", null, []) no se muestran.
 * Tras editar: ejecuta scripts/check.sh (y npm run noscript si cambias el teléfono).
 */
window.CARTA = {
  config: {
    url: "https://kasrawiiibit.github.io/jana-carta/",
    moneda: "€"
  },

  local: {
    nombre: "Jana",
    lema: "Desayunos y brunch marroquí",
    historia: {
      texto: "Jana es una cafetería de desayunos y brunch marroquí: msemen, harcha, baghrir y té con hierbabuena para empezar el día. Muy pronto os contaremos nuestra historia.",
      pendiente: true
    },
    direccion: "",
    mapsUrl: "",
    telefono: "",
    instagram: "",
    wifi: null,      // true / false; null = no se muestra
    terraza: null,   // true / false; null = no se muestra
    fotos: ["fachada", "interior-1", "interior-2", "barra"],
    // Varios tramos por día: [["08:00","13:00"],["17:00","20:00"]]; [] = cerrado.
    horarioPendiente: true,
    horario: { lun: [], mar: [], mie: [], jue: [], vie: [], sab: [], dom: [] }
  },

  alergenos: [
    { id: "gluten", nombre: "Gluten" },
    { id: "crustaceos", nombre: "Crustáceos" },
    { id: "huevo", nombre: "Huevo" },
    { id: "pescado", nombre: "Pescado" },
    { id: "cacahuetes", nombre: "Cacahuetes" },
    { id: "soja", nombre: "Soja" },
    { id: "lacteos", nombre: "Lácteos" },
    { id: "frutos-cascara", nombre: "Frutos de cáscara" },
    { id: "apio", nombre: "Apio" },
    { id: "mostaza", nombre: "Mostaza" },
    { id: "sesamo", nombre: "Sésamo" },
    { id: "sulfitos", nombre: "Sulfitos" },
    { id: "altramuces", nombre: "Altramuces" },
    { id: "moluscos", nombre: "Moluscos" }
  ],

  secciones: [
    {
      id: "desayunos", pagina: "desayunos.html", nav: "Desayunos",
      titulo: "Desayunos", cursiva: "& brunch",
      intro: "Cuatro fórmulas para empezar el día. Todas incluyen bebida.",
      platos: [
        {
          id: "ftor", nombre: "Ftor", precio: 5.95,
          descripcion: "Huevos a la sartén al estilo de casa.",
          incluye: ["Huevos a la sartén", "Aceitunas", "Aceite de oliva", "Pan"],
          bebida: "té o café",
          alergenos: ["gluten", "huevo"], revisar: true
        },
        {
          id: "desayuno-beldi", nombre: "Desayuno Beldi", precio: 8.00,
          descripcion: "El auténtico desayuno tradicional marroquí.",
          incluye: ["Msemen", "Harcha", "Baghrir", "Aceitunas", "Miel", "Mermelada", "Queso crema"],
          bebida: "café o té marroquí",
          alergenos: ["gluten", "lacteos"], revisar: true
        },
        {
          id: "mini-brunch-jana", nombre: "Mini Brunch Jana", precio: 9.50,
          descripcion: "Lo justo para empezar bien el día.",
          incluye: ["2 tostadas a elegir", "Zumo de naranja (pequeño)", "Aceitunas"],
          bebida: "café o té marroquí",
          alergenos: ["gluten"], revisar: true
        },
        {
          id: "brunch-jana", nombre: "Brunch Jana", precio: 15.00,
          descripcion: "Nuestro brunch completo.",
          incluye: [
            "4 tostadas variadas: chocolate y plátano, tomate y huevo, salmón y aguacate, atún",
            "Yogur con granola y frutos rojos",
            "Aceitunas",
            "Mini zumo de naranja natural"
          ],
          bebida: "café o té marroquí",
          alergenos: ["gluten", "huevo", "pescado", "lacteos", "frutos-cascara"], revisar: true
        }
      ]
    },
    {
      id: "tostadas", pagina: "tostadas.html", nav: "Tostadas",
      titulo: "Nuestras", cursiva: "tostadas",
      intro: "Las cuatro tostadas de nuestro Brunch Jana, también sueltas.",
      platos: [
        {
          id: "tostada-chocolate-platano", nombre: "Chocolate y plátano", precio: 4.50, pendiente: true,
          descripcion: "Crema de cacao, plátano, frutos rojos y nueces.",
          alergenos: ["gluten", "lacteos", "frutos-cascara"], revisar: true
        },
        {
          id: "tostada-tomate-huevo", nombre: "Tomate y huevo", precio: 4.50, pendiente: true,
          descripcion: "Tomate, hojas verdes y huevo a la plancha.",
          alergenos: ["gluten", "huevo"], revisar: true
        },
        {
          id: "tostada-salmon-aguacate", nombre: "Salmón y aguacate", precio: 6.50, pendiente: true,
          descripcion: "Aguacate, salmón ahumado y semillas de amapola.",
          alergenos: ["gluten", "pescado"], revisar: true
        },
        {
          id: "tostada-atun", nombre: "Atún", precio: 5.50, pendiente: true,
          descripcion: "Atún, tomate cherry y brotes verdes.",
          alergenos: ["gluten", "pescado"], revisar: true
        }
      ]
    },
    {
      id: "panes", pagina: "panes.html", nav: "Panes",
      titulo: "Panes", cursiva: "marroquíes",
      intro: "Los panes de un desayuno marroquí, para pedir sueltos.",
      platos: [
        {
          id: "msemen", nombre: "Msemen", precio: 2.50, pendiente: true,
          explica: "Torta hojaldrada a la plancha.",
          descripcion: "Doblada en cuadrado.",
          alergenos: ["gluten", "lacteos"], revisar: true
        },
        {
          id: "harcha", nombre: "Harcha", precio: 2.50, pendiente: true,
          explica: "Pan de sémola.",
          descripcion: "Tierno por dentro y tostado por fuera.",
          alergenos: ["gluten", "lacteos"], revisar: true
        },
        {
          id: "baghrir", nombre: "Baghrir", precio: 2.50, pendiente: true,
          explica: "Crepe de mil agujeros.",
          descripcion: "Esponjoso, de sémola, para empapar en miel.",
          alergenos: ["gluten"], revisar: true
        }
      ]
    },
    {
      id: "acompanar", pagina: "acompanar.html", nav: "Para acompañar",
      titulo: "Para", cursiva: "acompañar",
      intro: "Para completar tu desayuno.",
      platos: [
        {
          id: "huevos-sarten", nombre: "Huevos a la sartén", precio: 4.50, pendiente: true,
          descripcion: "Dos huevos en sartén de hierro con aceite de oliva.",
          alergenos: ["huevo"], revisar: true
        },
        {
          id: "yogur-granola", nombre: "Yogur con granola", precio: 4.00, pendiente: true,
          descripcion: "Yogur, granola y frutos rojos.",
          alergenos: ["lacteos", "gluten", "frutos-cascara"], revisar: true
        },
        {
          id: "miel-mermelada-queso", nombre: "Miel, mermelada y queso crema", precio: 2.50, pendiente: true,
          descripcion: "Trío para untar.",
          alergenos: ["lacteos"], revisar: true
        },
        {
          id: "aceitunas", nombre: "Aceitunas", precio: 2.00, pendiente: true,
          descripcion: "Verdes y moradas aliñadas.",
          alergenos: [], revisar: true
        }
      ]
    },
    {
      id: "bebidas", pagina: "bebidas.html", nav: "Bebidas",
      titulo: "Para", cursiva: "beber",
      intro: "Té marroquí, café y zumo natural.",
      platos: [
        {
          id: "te-vaso", nombre: "Té marroquí (vaso)", precio: 2.00, pendiente: true,
          descripcion: "Té verde con hierbabuena fresca.",
          alergenos: [], revisar: true
        },
        {
          id: "te-tetera", nombre: "Té marroquí (tetera)", precio: 4.50, pendiente: true,
          descripcion: "Tetera para compartir.",
          alergenos: [], revisar: true
        },
        {
          id: "cafe", nombre: "Café", precio: 1.60, pendiente: true,
          alergenos: [], revisar: true
        },
        {
          id: "zumo-naranja", nombre: "Zumo de naranja natural", precio: 3.00, pendiente: true,
          alergenos: [], revisar: true
        }
      ]
    }
  ]
};
