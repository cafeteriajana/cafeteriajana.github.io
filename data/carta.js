/*
 * Cafetería Jana · contenido de la carta
 * ---------------------------------------------------------------
 * Este es el ÚNICO archivo que hay que tocar para cambiar la carta.
 *
 * - Plato: id (minúsculas-con-guiones, igual que su foto), nombre, precio
 *   (número, con punto: 5.95) y alergenos (lista de ids de abajo).
 *   Opcionales: explica (qué es, en una línea; panes), descripcion, incluye (lista),
 *   bebida (texto), pendiente, revisar, webp, alt.
 * - webp: true → foto nueva img/platos/<id>-600.webp y <id>-1200.webp (npm run procesar-fotos);
 *   sin webp, img/platos/<id>.jpg. alt: descripción de la foto (si falta, el nombre).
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
          id: "ftor", nombre: "Ftor (desayuno marroquí)", precio: 5.95,
          descripcion: "Desayuno tradicional marroquí.",
          incluye: ["Huevos a la sartén", "Aceitunas", "Aceite de oliva", "Pan"],
          bebida: "café o té de la casa",
          alergenos: ["gluten", "huevo"], revisar: true,
          webp: true, alt: "Ftor visto desde arriba: sartén con dos huevos, aceitunas, cuenco de aceite de oliva y pan en un plato negro"
        },
        {
          id: "desayuno-beldi", nombre: "Beldi", precio: 9.50,
          descripcion: "El auténtico desayuno tradicional marroquí.",
          incluye: ["Msemen", "Harcha", "Baghrir", "Aceitunas", "Miel", "Mermelada", "Queso crema"],
          bebida: "café o té marroquí",
          alergenos: ["gluten", "lacteos"], revisar: true,
          webp: true, alt: "Desayuno Beldi en tabla de madera: huevo en sartén pequeña, msemen, harcha, miel, aceitunas y quesitos"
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
          alergenos: ["gluten", "huevo", "pescado", "lacteos", "frutos-cascara"], revisar: true,
          webp: true, alt: "Brunch Jana visto desde arriba: plato con cuatro tostadas variadas y tabla con zumo de naranja, aceitunas y yogur con granola"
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
          id: "tostada-tomate-huevo", nombre: "Tomate y huevo", precio: 6.95,
          descripcion: "Tomate, hojas verdes y huevo a la plancha.",
          alergenos: ["gluten", "huevo"], revisar: true
        },
        {
          id: "tostada-salmon-aguacate", nombre: "Salmón y aguacate", precio: 6.95,
          descripcion: "Aguacate, salmón ahumado y semillas de amapola.",
          alergenos: ["gluten", "pescado"], revisar: true
        },
        {
          id: "tostada-atun", nombre: "Atún", precio: 6.95,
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
      id: "salados", pagina: "salados.html", nav: "Salados",
      titulo: "Algo", cursiva: "salado",
      intro: "Bocadillos, bikinis y salados marroquíes.",
      platos: [
        {
          id: "bocadillo", nombre: "Bocadillo", precio: 6.50,
          alergenos: ["gluten", "huevo"], revisar: true,
          webp: true, alt: "Bocadillo envuelto en papel, cortado por la mitad, con ensalada de remolacha, pepino, tomate cherry, naranja y dos salsas"
        },
        {
          id: "bikini", nombre: "Bikini", precio: 4.80,
          alergenos: ["gluten", "lacteos", "huevo"], revisar: true,
          webp: true, alt: "Bikini cubierto de tortilla con un rollito de jamón, junto a rúcula, pepino y tomate cherry en un plato negro"
        },
        {
          id: "taco-frances", nombre: "Taco francés", precio: 7.95,
          alergenos: ["gluten", "lacteos"], revisar: true
        },
        {
          id: "mini-pizzas", nombre: "Mini-pizzas", precio: 2.00,
          descripcion: "Mini-pizzas artesanales hechas a mano.",
          alergenos: ["gluten", "lacteos"], revisar: true,
          webp: true, alt: "Mini-pizza de verduras asadas con queso fundido en un plato blanco cuadrado"
        },
        {
          id: "pastela-brewat", nombre: "Pastela y brewat", precio: 3.50,
          alergenos: ["gluten", "huevo", "frutos-cascara"], revisar: true,
          webp: true, alt: "Tres pastelas de hojaldre con almendra laminada en un plato negro"
        }
      ]
    },
    {
      id: "dulces", pagina: "dulces.html", nav: "Dulces",
      titulo: "Algo", cursiva: "dulce",
      intro: "Bollería y dulces de la casa.",
      platos: [
        {
          id: "magdalenas", nombre: "Magdalenas", precio: 1.65,
          alergenos: ["gluten", "huevo", "lacteos"], revisar: true,
          webp: true, alt: "Magdalenas caseras en cápsulas doradas sobre una tabla de madera, vistas desde arriba"
        },
        {
          id: "magdalenas-integrales", nombre: "Magdalenas integrales", precio: 1.95,
          alergenos: ["gluten", "huevo", "lacteos", "sesamo"], revisar: true,
          webp: true, alt: "Cuatro magdalenas integrales con semillas de sésamo, girasol y calabaza en una tabla de madera"
        },
        {
          id: "roll-nutella-pistacho", nombre: "Roll de Nutella o pistacho", precio: 4.80,
          descripcion: "Roll especial de la casa, relleno de Nutella o de pistacho.",
          alergenos: ["gluten", "lacteos", "huevo", "frutos-cascara", "soja"], revisar: true,
          webp: true, alt: "Roll de hojaldre cubierto de crema y trocitos de pistacho en un plato blanco"
        },
        {
          id: "bizcocho-chocolate", nombre: "Bizcocho de chocolate", precio: 4.80,
          alergenos: ["gluten", "huevo", "lacteos", "frutos-cascara"], revisar: true,
          webp: true, alt: "Tres porciones de bizcocho de chocolate con hilos de chocolate y media nuez, en una bandeja de madera"
        },
        {
          id: "zah-zah", nombre: "Zah zah", precio: 7.95,
          alergenos: ["lacteos", "frutos-cascara", "gluten", "soja"], revisar: true,
          webp: true, alt: "Zah zah en jarra de cristal con hilos de chocolate, nata, fresa, mango, frutos secos y una barrita de chocolate"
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
          id: "bowl-jana", nombre: "Bowl Jana", precio: 9.00,
          descripcion: "Bowl de yogur con avena fermentada, chía, muesli, frutos rojos y plátano. Acompañado de un mini zumo de naranja.",
          alergenos: ["lacteos", "gluten", "frutos-cascara"], revisar: true,
          webp: true, alt: "Bowl Jana visto desde arriba: yogur con muesli, plátano, frambuesas y arándanos, con un vasito de zumo de naranja"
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
      intro: "Té marroquí, café, zumos y batidos.",
      platos: [
        {
          id: "te-vaso", nombre: "Té marroquí", precio: 2.50,
          descripcion: "Té verde con hierbabuena fresca.",
          alergenos: [], revisar: true,
          webp: true, alt: "Vaso de té marroquí con hojas de hierbabuena sobre un tapete bordado y bandeja plateada"
        },
        {
          id: "te-tetera", nombre: "Té marroquí (tetera)", precio: 4.50, pendiente: true,
          descripcion: "Tetera para compartir.",
          alergenos: [], revisar: true
        },
        {
          id: "cafe", nombre: "Café solo", precio: 1.60, pendiente: true,
          alergenos: [], revisar: true
        },
        {
          id: "cafe-con-leche", nombre: "Café con leche", precio: 1.90,
          alergenos: ["lacteos"], revisar: true,
          webp: true, alt: "Café con leche espolvoreado con cacao en una taza de cristal sobre un plato negro"
        },
        {
          id: "zumo-naranja", nombre: "Zumo de naranja", precio: 4.80,
          alergenos: [], revisar: true,
          webp: true, alt: "Zumo de naranja natural en copa alta con pajita y una rodaja de naranja"
        },
        {
          id: "batido-fruta-dragon", nombre: "Batido de fruta del dragón", precio: 5.00,
          alergenos: ["lacteos"], revisar: true,
          webp: true, alt: "Batido de fruta del dragón, de color fucsia, en copa alta con pajita"
        },
        {
          id: "batido-proteinas-chocolate", nombre: "Batido de proteínas de chocolate", precio: 6.80,
          alergenos: ["lacteos"], revisar: true,
          webp: true, alt: "Batido de proteínas de chocolate en copa alta con pajita"
        }
      ]
    }
  ]
};
