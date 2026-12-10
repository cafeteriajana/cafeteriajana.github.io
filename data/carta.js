/*
 * Cafetería Jana · contenido de la carta
 * ---------------------------------------------------------------
 * Este es el ÚNICO archivo que hay que tocar para cambiar la carta.
 *
 * - Plato: id (minúsculas-con-guiones, igual que su foto), nombre, precio
 *   (número, con punto: 5.95) y alergenos (lista de ids de abajo).
 *   Opcionales: explica (qué es, en una línea; panes), descripcion, incluye (lista),
 *   bebida (texto), opciones, opcionesTitulo, pendiente, revisar, alergenosPendientes, webp, alt.
 * - opciones: ["Nutella", "Pistacho"] → etiquetas pequeñas bajo el nombre, siempre visibles
 *   ("Nutella · Pistacho"); opcionesTitulo (opcional) va delante ("Incluye bebida:").
 *   Si el plato tiene opciones, no se pinta además la pastilla de "bebida".
 * - alergenosPendientes: true → alérgenos sin confirmar: alergenos va vacío y la web
 *   muestra "Consulta los alérgenos al personal" (nunca alérgenos estimados).
 * - webp: true → foto nueva img/platos/<id>-600.webp y <id>-1200.webp (npm run procesar-fotos);
 *   sin webp, img/platos/<id>.jpg. alt: descripción de la foto (si falta, el nombre).
 * - Sección con bloques (Bebidas): bloques: [{ id, titulo, cursiva, nota }] y cada plato
 *   lleva bloque: "<id>"; la web los pinta en ese orden, con su título y su nota al final.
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
    fotos: [],   // fotos del local: pendientes (img/local/<nombre>.jpg); vacío = no se muestra el apartado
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
      intro: "Tres fórmulas para empezar el día, todas con bebida, y nuestro yogur con granola.",
      platos: [
        {
          id: "ftor", nombre: "Ftor (desayuno marroquí)", precio: 5.95,
          descripcion: "Desayuno tradicional marroquí.",
          incluye: ["Huevos a la sartén", "Aceitunas", "Aceite de oliva", "Pan"],
          bebida: "café o té de la casa",
          opcionesTitulo: "Incluye bebida:", opciones: ["Café", "Té de la casa"],
          alergenos: ["gluten", "huevo"], revisar: true,
          webp: true, alt: "Ftor visto desde arriba: dos huevos en sartén de hierro sobre un plato negro, con pan, aceitunas y aceite de oliva"
        },
        {
          id: "desayuno-beldi", nombre: "Beldi", precio: 9.50,
          descripcion: "El auténtico desayuno tradicional marroquí.",
          incluye: ["Msemen", "Harcha", "Baghrir", "Aceitunas", "Miel", "Mermelada", "Queso crema"],
          bebida: "café o té marroquí",
          opcionesTitulo: "Incluye bebida:", opciones: ["Café", "Té marroquí"],
          alergenos: ["gluten", "lacteos"], revisar: true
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
          opcionesTitulo: "Incluye bebida:", opciones: ["Café", "Té marroquí"],
          alergenos: ["gluten", "huevo", "pescado", "lacteos", "frutos-cascara"], revisar: true,
          webp: true, alt: "Brunch Jana visto desde arriba: plato blanco con cuatro tostadas (chocolate y plátano, atún, huevo, salmón y aguacate) junto a una tabla de madera con zumo de naranja"
        },
        {
          id: "yogur-granola", nombre: "Yogur con granola", precio: 9.00,
          descripcion: "Yogur, granola y frutos rojos.",
          alergenos: ["lacteos", "gluten", "frutos-cascara"], revisar: true,
          webp: true, alt: "Yogur con granola, frutos rojos y plátano en un cuenco sobre un plato blanco, con plátano con chocolate y un vasito de zumo de naranja"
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
          alergenos: ["gluten", "huevo"], revisar: true,
          webp: true, alt: "Tostada con huevo y semillas en un plato negro, con aceitunas, pepino, ensalada con tomates cherry y rodajas de naranja"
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
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "bikini", nombre: "Bikini", precio: 4.80,
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "taco-frances", nombre: "Taco francés", precio: 7.95,
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "mini-pizzas", nombre: "Mini-pizzas", precio: 2.00,
          descripcion: "Mini-pizzas artesanales hechas a mano.",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "pastela-brewat", nombre: "Pastela y brewat", precio: 3.50,
          alergenos: [], alergenosPendientes: true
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
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Magdalenas caseras con semillas y nueces en una bandeja de madera"
        },
        {
          id: "magdalenas-integrales", nombre: "Magdalenas integrales", precio: 1.95,
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Cuatro magdalenas integrales con semillas de girasol, calabaza y sésamo en una bandeja de madera"
        },
        {
          id: "roll-nutella-pistacho", nombre: "Roll de Nutella o pistacho", precio: 4.80,
          descripcion: "Roll especial de la casa, relleno de Nutella o de pistacho.",
          opciones: ["Nutella", "Pistacho"],
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Dos rolls de hojaldre con crema de pistacho y pistacho picado en una tabla de madera, vistos desde arriba"
        },
        {
          id: "bizcocho-chocolate", nombre: "Bizcocho de chocolate", precio: 4.80,
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "tortitas-pistacho", nombre: "Tortitas de pistacho", precio: 4.90,
          descripcion: "Tortitas con crema de pistacho y pistacho picado.",
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Tortitas apiladas con crema de pistacho y pistacho picado en un plato blanco, con un cuenco de pistachos detrás"
        }
      ]
    },
    {
      id: "bebidas", pagina: "bebidas.html", nav: "Bebidas",
      titulo: "Para", cursiva: "beber",
      intro: "Té marroquí, cafés, bebidas calientes, batidos naturales, refrescos y otras bebidas.",
      // Bloques dentro de la sección (carta oficial de Jana): cada plato dice el suyo en "bloque".
      bloques: [
        { id: "calientes", titulo: "Cafés y bebidas", cursiva: "calientes", nota: "Suplemento de hielo: +0,20 €" },
        { id: "naturales", titulo: "Batidos", cursiva: "naturales" },
        { id: "especiales", titulo: "Batidos", cursiva: "especiales" },
        { id: "otras", titulo: "Refrescos y", cursiva: "otras bebidas" }
      ],
      platos: [
        {
          id: "te-marroqui", nombre: "Té marroquí", precio: 2.50, bloque: "calientes",
          descripcion: "Té verde con hierbabuena fresca, servido en tetera.",
          alergenos: [], revisar: true,
          webp: true, alt: "Tetera plateada de té marroquí y vaso de té con hierbabuena sobre un tapete bordado y una bandeja plateada"
        },
        {
          id: "batidos-cremosos", nombre: "Batido cremoso", precio: 5.50, pendiente: true, bloque: "calientes",
          opciones: ["Frappé", "Matcha", "Limón"],
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Tres batidos cremosos en vasos ondulados: frappé de café, matcha y limón"
        },
        {
          id: "cafe", nombre: "Café solo", precio: 1.50, bloque: "calientes",
          alergenos: [], revisar: true
        },
        {
          id: "cortado", nombre: "Cortado", precio: 1.60, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "americano", nombre: "Americano", precio: 1.60, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "capuchino", nombre: "Capuchino", precio: 2.20, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "cafe-bombon", nombre: "Café bombón", precio: 2.25, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "carajillo", nombre: "Carajillo", precio: 2.55, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "cortado-especial", nombre: "Cortado especial", precio: 1.50, bloque: "calientes", pendiente: true,
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "cafe-con-leche", nombre: "Café con leche", precio: 1.90, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "colacao", nombre: "ColaCao", precio: 2.00, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "chocolate-taza", nombre: "Chocolate a la taza", precio: 2.50, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "vaso-leche", nombre: "Vaso de leche", precio: 1.50, bloque: "calientes",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-fresa-leche", nombre: "Fresa y leche", precio: 5.25, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-fresa-naranja", nombre: "Fresa y naranja", precio: 5.50, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-fresa-platano-leche", nombre: "Fresa, plátano y leche", precio: 5.50, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-mango-naranja", nombre: "Mango y naranja", precio: 5.75, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-aguacate-leche", nombre: "Aguacate y leche", precio: 5.50, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-pina-mango-naranja", nombre: "Piña, mango y naranja", precio: 5.75, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-mango-platano-naranja", nombre: "Mango, plátano y naranja", precio: 5.75, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-aguacate-platano-leche", nombre: "Aguacate, plátano y leche", precio: 5.75, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-mango-fresa-naranja", nombre: "Mango, fresa y naranja", precio: 5.75, bloque: "naturales",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "zumo-naranja", nombre: "Zumo de naranja", precio: 3.00, pendiente: true, bloque: "naturales",
          alergenos: [], revisar: true,
          webp: true, alt: "Zumo de naranja natural en copa alta con pajita, una rodaja de naranja en el borde y un gajo al pie"
        },
        {
          id: "tropical", nombre: "Tropical", precio: 5.75, bloque: "especiales",
          descripcion: "Fresa, piña y naranja.",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "pasion", nombre: "Pasión", precio: 6.25, bloque: "especiales",
          descripcion: "Maracuyá, mango y piña.",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "violeta", nombre: "Violeta", precio: 6.25, bloque: "especiales",
          descripcion: "Frambuesa, moras, arándanos y leche.",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "panache", nombre: "Panaché", precio: 5.75, bloque: "especiales",
          descripcion: "Frutos rojos, piña, mango y naranja.",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "dragon-rojo", nombre: "Dragón rojo", precio: 6.25, bloque: "especiales",
          descripcion: "Pitaya, mango, piña y naranja.",
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Batido Dragón rojo de pitaya, de color fucsia, en copa alta con pajita y frutos rojos con hierbabuena al pie"
        },
        {
          id: "zah-zah", nombre: "Zah zah", precio: 7.95, bloque: "especiales",
          descripcion: "Aguacate y frutos secos con toppings de Kit Kat, Oreo, Kinder Bueno y fruta fresca.",
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Zah zah en jarra de cristal con hilos de chocolate, nata, fresa, mango, plátano, frutos secos y una barrita de chocolate"
        },
        {
          id: "valenciano", nombre: "Valenciano", precio: 4.75, bloque: "especiales",
          descripcion: "Zumo de naranja con helado de vainilla.",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-al-gusto", nombre: "Batido al gusto", precio: 6.25, bloque: "especiales",
          descripcion: "Tres frutas a elegir con base de leche o zumo de naranja.",
          opcionesTitulo: "Base:", opciones: ["Leche", "Zumo de naranja"],
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "batido-proteinas-chocolate", nombre: "Batido de proteínas de chocolate", precio: 6.80, bloque: "especiales",
          alergenos: [], alergenosPendientes: true,
          webp: true, alt: "Batido de proteínas de chocolate en copa alta con pajita y onzas de chocolate al pie"
        },
        {
          id: "refrescos", nombre: "Refrescos", precio: 2.95, bloque: "otras",
          opciones: ["Coca-Cola", "Coca-Cola Zero", "Fanta naranja", "Fanta limón", "Vichy Catalan", "Fuze Tea", "Tónica"],
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "zumo-granini", nombre: "Zumo Granini", precio: 2.15, bloque: "otras",
          opciones: ["Piña", "Melocotón"],
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "agua-pequena", nombre: "Agua pequeña", precio: 1.50, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "agua-grande", nombre: "Agua grande", precio: 2.50, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "cacaolat-cristal", nombre: "Cacaolat de cristal", precio: 2.75, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "cacaolat-pequeno", nombre: "Cacaolat pequeño", precio: 2.00, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "estrella-damm", nombre: "Estrella Damm", precio: 3.00, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "damm-lemon", nombre: "Damm Lemon", precio: 3.00, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "estrella-damm-quinto", nombre: "Estrella Damm 1/5", precio: 2.25, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        },
        {
          id: "copa-vino", nombre: "Copa de vino", precio: 3.00, bloque: "otras",
          alergenos: [], alergenosPendientes: true
        }
      ]
    }
  ]
};
