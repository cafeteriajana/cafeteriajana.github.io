/*
 * Cafetería Jana · contenido de la carta
 * ---------------------------------------------------------------
 * Este es el ÚNICO archivo que hay que tocar para cambiar la carta (los textos de la interfaz están en data/textos.js).
 *
 * IDIOMAS (2026-12-11): catalán (por defecto), castellano e inglés, en este orden. Todo texto que se traduce se escribe
 * con t("catalán", "castellano", "inglés") y va junto al producto, en un solo sitio. Un texto sin t(...) (una cadena
 * normal) sale igual en los tres idiomas: así los nombres marroquíes (Ftor, Beldi, Msemen, Harcha, Zah zah, Pastela,
 * Brewat) no se traducen. Los precios no cambian de idioma. Si falta un idioma, se usa el castellano.
 *
 * - Plato: id (minúsculas-con-guiones, igual que su foto), nombre, precio
 *   (número, con punto: 5.95) y alergenos (lista de ids de abajo).
 *   Opcionales: explica (qué es, en una línea; panes), descripcion, incluye (lista),
 *   bebida (texto), opciones, opcionesTitulo, variantes, pendiente, revisar, webp, alt.
 * - opciones: [t(...), "Nutella"] → etiquetas pequeñas bajo el nombre, siempre visibles
 *   ("Nutella · Pistacho"); opcionesTitulo (opcional) va delante ("Incluye bebida:").
 *   Si el plato tiene opciones, no se pinta además la pastilla de "bebida".
 * - opciones: lista de textos; una opción con precio es { nombre: t(...), total: 3.00 } (lo que vale el pan con ese extra, precio TOTAL: pan + extra; el aceite, 2,00 €).
 * - variantes también puede llevar `detalle` (t): texto pequeño bajo el nombre del tipo (ingredientes).
 * - variantes: [{ nombre: t(...), precio: 1.65 }, ...] → un producto con varios tipos y su precio ("Normal 1,65 € ·
 *   Integral 1,95 €"); el plato lleva precio: null.
 * - alergenos: lo que el plato CONTIENE AL MENOS (solo lo seguro por la descripción; la lista NO es completa y la web lo
 *   dice). Cada tipo, relleno o sabor puede llevar sus propios alergenos, que se suman a los del plato:
 *   { nombre, alergenos: [...] }. config.alergenosCompletos: false mientras no haya hoja firmada (sin filtro ni tabla).
 * - webp: true → foto nueva img/platos/<id>-600.webp y <id>-1200.webp (npm run procesar-fotos).
 *   alt: descripción de la foto (obligatorio con webp, en los tres idiomas).
 * - transparente: true → foto con fondo transparente (bebidas): se pone sobre un rectángulo crema redondeado.
 * - Las fotos se muestran COMPLETAS (sin recorte, esquinas redondeadas): npm run fotos-completas las genera y escribe data/fotos.js.
 * - Sección con bloques (Bebidas): bloques: [{ id, titulo, cursiva, nota }] y cada plato
 *   lleva bloque: "<id>"; la web los pinta en ese orden, con su título y su nota al final.
 * - pendiente: true  → precio orientativo; al cliente se le muestra igual,
 *   solo sale un aviso en la consola del navegador en index.html.
 * - Campos del local vacíos ("", null, []) no se muestran.
 * Tras editar: ejecuta scripts/check.sh (y npm run noscript si cambias el teléfono).
 */
var t = function (ca, es, en) { return { ca: ca, es: es, en: en }; };

window.CARTA = {
  config: {
    url: "https://janacafeteria.com/",
    moneda: "€",
    idiomas: ["ca", "es", "en"],   // el primero es el de por defecto
    // Versión de las fotos de img/platos/: cambiarla cada vez que se rehacen (así el móvil no enseña la de la caché).
    fotos: "2026-12-29",
    alergenosCompletos: false
  },

  local: {
    nombre: "Jana",
    lema: t("Cafè, brunch i molt més", "Café, brunch y mucho más", "Coffee, brunch and much more"),
    historia: {
      texto: t(
        "Jana és una cafeteria d'esmorzars i brunch marroquí: msemen, harcha, baghrir i te amb menta per començar el dia. Molt aviat us explicarem la nostra història.",
        "Jana es una cafetería de desayunos y brunch marroquí: msemen, harcha, baghrir y té con hierbabuena para empezar el día. Muy pronto os contaremos nuestra historia.",
        "Jana is a Moroccan breakfast and brunch café: msemen, harcha, baghrir and mint tea to start the day. Very soon we will tell you our story."),
      pendiente: true
    },
    // Datos reales (2026-12-12, Adam): se usan en la sección «Vine a visitar-nos» del inicio.
    direccion: "Avinguda de Jaume I, 348, Terrassa, Barcelona",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Avinguda+de+Jaume+I+348+Terrassa+Barcelona",
    telefono: "+34 668 54 53 13",
    instagram: "jana.Terrassa",
    // Sección del inicio «Vine a visitar-nos» (textos tal como los pasó Adam; el horario estructurado de abajo sigue pendiente).
    visita: {
      titulo: t("Vine a visitar-nos", "Ven a visitarnos", "Come and visit us"),
      lema: t("Petits plaers, grans moments.", "Pequeños placeres, grandes momentos.", "Small pleasures, big moments."),
      horarioT: t("Horari d'obertura", "Horario de apertura", "Opening hours"),
      horario: [
        { dias: t("De dimarts a dissabte", "De martes a sábado", "Tuesday to Saturday"), horas: "9.00 – 20.30 h" },
        { dias: t("Diumenge", "Domingo", "Sunday"), horas: "9.00 – 14.00 h" },
        { dias: t("Dilluns", "Lunes", "Monday"), cerrado: t("Tancat", "Cerrado", "Closed") }
      ],
      dondeT: t("On som", "Dónde estamos", "Find us"),
      direccion: ["Avinguda de Jaume I, 348", "Terrassa, Barcelona"],
      contactoT: t("Contacte i reserves", "Contacto y reservas", "Contact and bookings"),
      telefonoT: t("Telèfon i WhatsApp", "Teléfono y WhatsApp", "Phone and WhatsApp"),
      instagramT: t("Segueix-nos a Instagram", "Síguenos en Instagram", "Follow us on Instagram"),
      firma: t("JANA · Cafè, brunch i molt més.", "JANA · Café, brunch y mucho más.", "JANA · Coffee, brunch and much more.")
    },
    wifi: null,      // true / false; null = no se muestra
    terraza: null,   // true / false; null = no se muestra
    fotos: [],   // fotos del local: pendientes (img/local/<nombre>.jpg); vacío = no se muestra el apartado
    // Varios tramos por día: ["09:00","20:30"]; [] = cerrado.
    horarioPendiente: true,
    horario: { mar: [], mie: [], jue: [], vie: [], sab: [], dom: [] }
  },

  alergenos: [
    { id: "gluten", nombre: t("Gluten", "Gluten", "Gluten") },
    { id: "crustaceos", nombre: t("Crustacis", "Crustáceos", "Crustaceans") },
    { id: "huevo", nombre: t("Ou", "Huevo", "Egg") },
    { id: "pescado", nombre: t("Peix", "Pescado", "Fish") },
    { id: "cacahuetes", nombre: t("Cacauets", "Cacahuetes", "Peanuts") },
    { id: "soja", nombre: t("Soja", "Soja", "Soy") },
    { id: "lacteos", nombre: t("Làctics", "Lácteos", "Dairy") },
    { id: "frutos-cascara", nombre: t("Fruits de closca", "Frutos de cáscara", "Tree nuts") },
    { id: "apio", nombre: t("Api", "Apio", "Celery") },
    { id: "mostaza", nombre: t("Mostassa", "Mostaza", "Mustard") },
    { id: "sesamo", nombre: t("Sèsam", "Sésamo", "Sesame") },
    { id: "sulfitos", nombre: t("Sulfits", "Sulfitos", "Sulphites") },
    { id: "altramuces", nombre: t("Tramussos", "Altramuces", "Lupin") },
    { id: "moluscos", nombre: t("Mol·luscs", "Moluscos", "Molluscs") }
  ],

  secciones: [
    {
      id: "desayunos", pagina: "desayunos.html",
      nav: t("Esmorzars", "Desayunos", "Breakfasts"),
      titulo: t("Esmorzars", "Desayunos", "Breakfasts"), cursiva: t("& brunch", "& brunch", "& brunch"),
      meta: t("Ftor, Beldi i Brunch Jana: esmorzars marroquins amb cafè o te inclòs.",
              "Ftor, Beldi y Brunch Jana: desayunos marroquíes con café o té incluido.",
              "Ftor, Beldi and Brunch Jana: Moroccan breakfasts with coffee or tea included."),
      intro: t("El plaer de començar bé el dia.",
               "El placer de empezar bien el día.",
               "The pleasure of starting the day well."),
      // Orden de Adam (2026-12-11): las cuatro fórmulas y Jana Bowl el último, aunque se mezclen fichas con foto y sin foto.
      ordenFijo: true,
      platos: [
        {
          id: "brunch-jana", nombre: "Brunch Jana", precio: 15.00,
          descripcion: t("El nostre brunch complet.", "Nuestro brunch completo.", "Our full brunch."),
          incluye: [
            t("4 torrades variades: xocolata i plàtan, salmó i alvocat i dues de tonyina",
              "4 tostadas variadas: chocolate y plátano, salmón y aguacate y dos de atún",
              "4 assorted toasts: chocolate and banana, salmon and avocado and two tuna"),
            t("Iogurt amb granola i fruits vermells", "Yogur con granola y frutos rojos", "Yogurt with granola and red berries"),
            t("Olives", "Aceitunas", "Olives"),
            t("Mini suc de taronja natural", "Mini zumo de naranja natural", "Mini fresh orange juice")
          ],
          bebida: t("cafè o te marroquí", "café o té marroquí", "coffee or Moroccan tea"),
          opcionesTitulo: t("Inclou beguda:", "Incluye bebida:", "Drink included:"),
          opciones: [t("Cafè", "Café", "Coffee"), t("Te marroquí", "Té marroquí", "Moroccan tea")],
          alergenos: ["gluten", "pescado", "lacteos"],
          webp: true,
          alt: t("Brunch Jana vist des de dalt: safata de fusta rodona amb quatre torrades (salmó i alvocat, dues de tonyina amb tomàquet, xocolata i plàtan), iogurt amb granola i maduixa, suc de taronja i olives",
                 "Brunch Jana visto desde arriba: bandeja de madera redonda con cuatro tostadas (salmón y aguacate, dos de atún con tomate, chocolate y plátano), yogur con granola y fresa, zumo de naranja y aceitunas",
                 "Brunch Jana seen from above: round wooden board with four toasts (salmon and avocado, two with tuna and tomato, chocolate and banana), yogurt with granola and strawberry, orange juice and olives")
        },
        {
          id: "mini-brunch-jana", nombre: "Mini Brunch Jana", precio: 9.95,
          descripcion: t("Just el que cal per començar bé el dia.", "Lo justo para empezar bien el día.", "Just enough to start the day right."),
          incluye: [
            t("2 torrades a escollir", "2 tostadas a elegir", "2 toasts of your choice"),
            t("Suc de taronja (petit)", "Zumo de naranja (pequeño)", "Orange juice (small)"),
            t("Olives", "Aceitunas", "Olives")
          ],
          bebida: t("cafè o te marroquí", "café o té marroquí", "coffee or Moroccan tea"),
          opcionesTitulo: t("Inclou beguda:", "Incluye bebida:", "Drink included:"),
          opciones: [t("Cafè", "Café", "Coffee"), t("Te marroquí", "Té marroquí", "Moroccan tea")],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Mini Brunch Jana: safata de fusta amb dues torrades i olives, un got de suc de taronja i te marroquí en tetera",
                 "Mini Brunch Jana: tabla de madera con dos tostadas y aceitunas, un vaso de zumo de naranja y té marroquí en tetera",
                 "Mini Brunch Jana: wooden board with two toasts and olives, a glass of orange juice and Moroccan tea in a teapot")
        },
        {
          id: "ftor", nombre: t("Ftor (esmorzar marroquí)", "Ftor (desayuno marroquí)", "Ftor (Moroccan breakfast)"), precio: 5.95,
          descripcion: t("Esmorzar tradicional marroquí.", "Desayuno tradicional marroquí.", "Traditional Moroccan breakfast."),
          incluye: [
            t("Ous a la paella", "Huevos a la sartén", "Pan-fried eggs"),
            t("Olives", "Aceitunas", "Olives"),
            t("Oli d'oliva", "Aceite de oliva", "Olive oil"),
            t("Pa", "Pan", "Bread")
          ],
          bebida: t("cafè o te de la casa", "café o té de la casa", "coffee or house tea"),
          opcionesTitulo: t("Inclou beguda:", "Incluye bebida:", "Drink included:"),
          opciones: [t("Cafè", "Café", "Coffee"), t("Te de la casa", "Té de la casa", "House tea")],
          alergenos: ["gluten", "huevo", "sesamo"],
          webp: true,
          alt: t("Ftor vist des de dalt: dos ous en una paella de ferro negra sobre una safata negra, amb pa de sèsam, olives i oli d'oliva",
                 "Ftor visto desde arriba: dos huevos en una sartén de hierro negra sobre una bandeja negra, con pan de sésamo, aceitunas y aceite de oliva",
                 "Ftor seen from above: two eggs in a black cast-iron pan on a black tray, with sesame bread, olives and olive oil")
        },
        {
          id: "desayuno-beldi", nombre: "Beldi", precio: 9.95,
          descripcion: t("L'autèntic esmorzar tradicional marroquí.", "El auténtico desayuno tradicional marroquí.", "The authentic traditional Moroccan breakfast."),
          incluye: [
            "Msemen", "Harcha",
            t("Ou", "Huevo", "Egg"),
            t("Olives", "Aceitunas", "Olives"),
            t("Mel", "Miel", "Honey"),
            t("Melmelada", "Mermelada", "Jam"),
            t("Formatge cremós", "Queso crema", "Cream cheese"),
            t("Embotit", "Embutido", "Cold cuts")
          ],
          bebida: t("cafè o te marroquí", "café o té marroquí", "coffee or Moroccan tea"),
          opcionesTitulo: t("Inclou beguda:", "Incluye bebida:", "Drink included:"),
          opciones: [t("Cafè", "Café", "Coffee"), t("Te marroquí", "Té marroquí", "Moroccan tea")],
          alergenos: ["gluten", "huevo", "lacteos"],
          webp: true,
          alt: t("Beldi: safata de fusta amb msemen, harcha, pernil, ou a la paella, mel, melmelada, formatge cremós i olives",
                 "Beldi: bandeja de madera con msemen, harcha, jamón, huevo a la sartén, miel, mermelada, queso crema y aceitunas",
                 "Beldi: wooden board with msemen, harcha, ham, a pan-fried egg, honey, jam, cream cheese and olives")
        },
        {
          id: "yogur-granola", nombre: "Jana Bowl", precio: 9.00,
          descripcion: t("Iogurt, granola i fruits vermells.", "Yogur, granola y frutos rojos.", "Yogurt, granola and red berries."),
          alergenos: ["gluten", "lacteos"],
          webp: true,
          alt: t("Jana Bowl: iogurt amb granola, nabius, maduixes, gerds i menta en un bol sobre un plat blanc, amb plàtan i un got de suc de taronja",
                 "Jana Bowl: yogur con granola, arándanos, fresas, frambuesas y hierbabuena en un cuenco sobre un plato blanco, con plátano y un vaso de zumo de naranja",
                 "Jana Bowl: yogurt with granola, blueberries, strawberries, raspberries and mint in a bowl on a white plate, with a banana and a glass of orange juice")
        }
      ]
    },
    {
      id: "tostadas", pagina: "tostadas.html",
      nav: t("Torrades", "Tostadas", "Toasts"),
      titulo: t("Torrades", "Tostadas", "Toasts"), cursiva: "",
      meta: t("Torrades de xocolata i plàtan, ou i formatge, salmó i alvocat, tonyina, alvocat sol, hummus amb guacamole i guacamole amb ous remenats.",
              "Tostadas de chocolate y plátano, huevo y queso, salmón y aguacate, atún, solo aguacate, hummus con guacamole y guacamole con huevos revueltos.",
              "Toasts with chocolate and banana, egg and cheese, salmon and avocado, tuna, plain avocado, hummus with guacamole, and guacamole with scrambled eggs."),
      intro: t("Les nostres opcions de torrades grans amb pa rústic.",
               "Nuestras opciones de tostadas grandes con pan rústico.",
               "Our options of large toasts on rustic bread."),
      // Fotos nuevas de la clienta (2026-12-11) en 4 tostadas; chocolate y plátano con foto desde 2026-12-12.
      ordenFijo: true,   // la de huevo y queso va sin foto y en su sitio (2.ª), no al final
      platos: [
        {
          id: "tostada-chocolate-platano", nombre: t("Xocolata i plàtan", "Chocolate y plátano", "Chocolate and banana"), precio: 6.95, pendiente: true,
          descripcion: t("Crema de cacau, plàtan, fruits vermells i nous.", "Crema de cacao, plátano, frutos rojos y nueces.", "Cocoa spread, banana, red berries and walnuts."),
          alergenos: ["gluten", "frutos-cascara"],
          webp: true,
          alt: t("Torrada amb crema de cacau, plàtan, maduixes i nabius en una safata ovalada de fusta",
                 "Tostada con crema de cacao, plátano, fresas y arándanos en una bandeja ovalada de madera",
                 "Toast with cocoa spread, banana, strawberries and blueberries on an oval wooden tray")
        },
        {
          id: "tostada-tomate-huevo", nombre: t("Ou i formatge", "Huevo y queso", "Egg and cheese"), precio: 6.95,
          descripcion: t("Ous, formatge i alvocat.", "Huevos, queso y aguacate.", "Eggs, cheese and avocado."),
          alergenos: ["gluten", "huevo", "lacteos"]
        },
        {
          id: "tostada-salmon-aguacate", nombre: t("Salmó i alvocat", "Salmón y aguacate", "Salmon and avocado"), precio: 7.50,
          descripcion: t("Alvocat, salmó fumat i llavors de rosella.", "Aguacate, salmón ahumado y semillas de amapola.", "Avocado, smoked salmon and poppy seeds."),
          alergenos: ["gluten", "pescado", "lacteos"],
          webp: true,
          alt: t("Torrada amb formatge cremós, alvocat i salmó fumat sobre una taula de fusta",
                 "Tostada con queso crema, aguacate y salmón ahumado sobre una tabla de madera",
                 "Toast with cream cheese, avocado and smoked salmon on a wooden board")
        },
        {
          id: "tostada-atun", nombre: t("Tonyina", "Atún", "Tuna"), precio: 6.95,
          descripcion: t("Tonyina, tomàquet cherry i brots verds.", "Atún, tomate cherry y brotes verdes.", "Tuna, cherry tomatoes and green shoots."),
          alergenos: ["gluten", "pescado"],
          webp: true,
          alt: t("Torrada amb tonyina, alvocat, rúcula i olives negres en una safata de fusta ovalada",
                 "Tostada con atún, aguacate, rúcula y aceitunas negras en una bandeja de madera ovalada",
                 "Toast with tuna, avocado, rocket and black olives on an oval wooden tray")
        },
        {
          id: "tostada-francesa", nombre: t("Torrada francesa", "Tostada francesa", "French toast"), precio: 7.00,
          descripcion: t("Dues torrades de brioix daurat amb plàtan, fruits vermells, mel i festuc.",
                         "Dos tostadas de brioche dorado con plátano, frutos rojos, miel y pistacho.",
                         "Two slices of golden brioche toast with banana, red berries, honey and pistachio."),
          alergenos: ["gluten", "frutos-cascara"],
          webp: true,
          alt: t("Dues torrades franceses amb plàtan, maduixes, sucre llustre i un bol de nata en un plat negre",
                 "Dos tostadas francesas con plátano, fresas, azúcar glas y un cuenco de nata en un plato negro",
                 "Two slices of French toast with banana, strawberries, icing sugar and a bowl of whipped cream on a black plate")
        },
        {
          id: "tostada-aguacate", nombre: t("Torrada d'alvocat", "Tostada de aguacate", "Avocado toast"), precio: null,
          descripcion: t("Pa torrat amb guacamole cremós, alvocat fresc, tomàquets cherry, microbrots i flors comestibles.", "Pan tostado con guacamole cremoso, aguacate fresco, tomates cherry, microbrotes y flores comestibles.", "Toasted bread with creamy guacamole, fresh avocado, cherry tomatoes, microgreens and edible flowers."),
          alergenos: ["gluten"],
          webp: true,
          alt: t("Torrada amb guacamole, làmines d'alvocat, mitges tomàquets cherry, microbrots i flors grogues i morades sobre una taula de fusta", "Tostada con guacamole, láminas de aguacate, mitades de tomate cherry, microbrotes y flores amarillas y moradas sobre una tabla de madera", "Toast with guacamole, avocado slices, halved cherry tomatoes, microgreens and yellow and purple flowers on a wooden board")
        },
        {
          id: "tostada-hummus-guacamole", nombre: t("Torrada d'hummus i guacamole", "Tostada de hummus y guacamole", "Hummus and guacamole toast"), precio: null,
          descripcion: t("Pa torrat amb hummus cremós, guacamole, pastanaga ratllada, olives negres i rúcula.", "Pan tostado con hummus cremoso, guacamole, zanahoria rallada, aceitunas negras y rúcula.", "Toasted bread with creamy hummus, guacamole, grated carrot, black olives and rocket."),
          alergenos: ["gluten", "sesamo"],
          webp: true,
          alt: t("Torrada meitat amb hummus i meitat amb guacamole, amb pastanaga ratllada, olives negres, rúcula i flors grogues sobre una taula de fusta", "Tostada mitad con hummus y mitad con guacamole, con zanahoria rallada, aceitunas negras, rúcula y flores amarillas sobre una tabla de madera", "Toast half spread with hummus and half with guacamole, with grated carrot, black olives, rocket and yellow flowers on a wooden board")
        },
        {
          id: "tostada-guacamole-huevos", nombre: t("Torrada de guacamole i ous remenats", "Tostada de guacamole y huevos revueltos", "Guacamole and scrambled egg toast"), precio: null,
          descripcion: t("Pa torrat amb una base de guacamole cremós, ous remenats i rúcula.", "Pan tostado con una base de guacamole cremoso, huevos revueltos y rúcula.", "Toasted bread with a creamy guacamole base, scrambled eggs and rocket."),
          alergenos: ["gluten", "huevo"],
          webp: true,
          alt: t("Torrada amb guacamole, ous remenats, cibulet picat i rúcula sobre una taula de fusta", "Tostada con guacamole, huevos revueltos, cebollino picado y rúcula sobre una tabla de madera", "Toast with guacamole, scrambled eggs, chopped chives and rocket on a wooden board")
        }
      ]
    },
    {
      id: "panes", pagina: "panes.html",
      nav: t("Especialitats de la casa", "Especialidades de la casa", "House specialties"),
      titulo: t("Especialitats", "Especialidades", "House"), cursiva: t("de la casa", "de la casa", "specialties"),
      meta: t("Msemen i harcha, farcits al teu gust: les especialitats de la casa.",
              "Msemen y harcha, rellenos a tu gusto: las especialidades de la casa.",
              "Msemen and harcha, filled the way you like: our house specialties."),
      intro: t("Els pans d'un esmorzar marroquí, per demanar sols.",
               "Los panes de un desayuno marroquí, para pedir sueltos.",
               "The breads of a Moroccan breakfast, to order on their own."),
      platos: [
        {
          id: "msemen", nombre: "Msemen", precio: 1.80, pendiente: true,
          explica: t("Coca fullada a la planxa.", "Torta hojaldrada a la plancha.", "Flaky flatbread cooked on the griddle."),
          descripcion: t("Doblegada en quadrat.", "Doblada en cuadrado.", "Folded into a square."),
          opcionesTitulo: t("Farcit a escollir:", "Relleno a elegir:", "Filling of your choice:"),
          opciones: [
            { nombre: "Nutella", total: 3.50, alergenos: ["soja", "lacteos", "frutos-cascara"] },
            { nombre: t("Formatge cremós", "Queso crema", "Cream cheese"), total: 3.00, alergenos: ["lacteos"] },
            { nombre: t("Formatge", "Queso", "Cheese"), total: 3.00, alergenos: ["lacteos"] },
            { nombre: t("Oli d'oliva", "Aceite de oliva", "Olive oil"), total: 2.00 },
            { nombre: t("Mel", "Miel", "Honey"), total: 3.00 }
          ],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Msemen doblegats en quadrat, daurats a la planxa, apilats en un cistell",
                 "Msemen doblados en cuadrado, dorados a la plancha, apilados en una cesta",
                 "Msemen folded into squares, golden from the griddle, stacked in a basket")
        },
        {
          // Nuevo (2026-12-12): tres salados y tres dulces, cada uno con su precio (datos de Adam). Foto: collage de los 6 (la ficha
          // recorta el centro; la foto ampliada enseña el collage entero).
          id: "msemen-relleno", nombre: t("Msemen farcit", "Msemen relleno", "Stuffed msemen"), precio: null,
          variantes: [
            { nombre: t("Pollastre i formatge", "Pollo y queso", "Chicken and cheese"), precio: 6.50, alergenos: ["lacteos"] },
            { nombre: t("Embotit i formatge", "Embutido y queso", "Cold cuts and cheese"), precio: 4.50, alergenos: ["lacteos"] },
            { nombre: t("Tonyina i formatge", "Atún y queso", "Tuna and cheese"), precio: 5.00, alergenos: ["pescado", "lacteos"] },
            { nombre: t("Festuc", "Pistacho", "Pistachio"), precio: 5.95, alergenos: ["frutos-cascara"] },
            { nombre: "Nutella", precio: 5.50, alergenos: ["soja", "lacteos", "frutos-cascara"] },
            { nombre: t("Mel amb fruits vermells", "Miel con frutos rojos", "Honey with red berries"), precio: 4.50 }
          ],
          descripcion: t("Salats (pollastre, embotit, tonyina) i dolços (festuc, Nutella, mel).",
                         "Salados (pollo, embutido, atún) y dulces (pistacho, Nutella, miel).",
                         "Savoury (chicken, cold cuts, tuna) and sweet (pistachio, Nutella, honey)."),
          alergenos: ["gluten"],
          webp: true,
          alt: t("Sis msemen farcits a la planxa en plats blancs: tres salats a dalt i tres dolços a baix (festuc, xocolata amb maduixa, fruits secs)",
                 "Seis msemen rellenos a la plancha en platos blancos: tres salados arriba y tres dulces abajo (pistacho, chocolate con fresa, frutos secos)",
                 "Six stuffed msemen grilled on white plates: three savoury on top and three sweet below (pistachio, chocolate with strawberry, nuts)")
        },
        {
          id: "harcha", nombre: "Harcha", precio: 1.80, pendiente: true,
          explica: t("Pa de sèmola.", "Pan de sémola.", "Semolina bread."),
          descripcion: t("Tendre per dins i torrat per fora.", "Tierno por dentro y tostado por fuera.", "Soft inside, toasted outside."),
          opcionesTitulo: t("Farcit a escollir:", "Relleno a elegir:", "Filling of your choice:"),
          opciones: [
            { nombre: "Nutella", total: 3.50, alergenos: ["soja", "lacteos", "frutos-cascara"] },
            { nombre: t("Formatge cremós", "Queso crema", "Cream cheese"), total: 3.00, alergenos: ["lacteos"] },
            { nombre: t("Formatge", "Queso", "Cheese"), total: 3.00, alergenos: ["lacteos"] },
            { nombre: t("Oli d'oliva", "Aceite de oliva", "Olive oil"), total: 2.00 },
            { nombre: t("Mel", "Miel", "Honey"), total: 3.00 }
          ],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Cistell ple de harchas rodones, daurades i cruixents de sèmola",
                 "Cesta llena de harchas redondas, doradas y con sémola crujiente",
                 "Basket full of round golden harcha with crunchy semolina")
        }
      ]
    },
    {
      id: "salados", pagina: "salados.html",
      nav: t("Salats", "Salados", "Savoury"),
      titulo: t("Salats", "Salados", "Savoury"), cursiva: "",
      meta: t("Entrepans vegetals i d'embotit, bikini, taco francès, mini-pizzes i pastela: el salat de Jana.",
              "Bocadillos vegetales y de embutido, bikini, taco francés, mini-pizzas y pastela: lo salado de Jana.",
              "Salad and cold cuts sandwiches, bikini, French tacos, mini pizzas and pastela: Jana's savoury dishes."),
      intro: t("Entrepans, bikinis i salats.", "Bocadillos, bikinis y salados.", "Sandwiches, bikinis and savoury bites."),
      platos: [
        {
          // Nuevo (2026-12-12, Adam): «Bocadillos vegetales», los bocadillos de Salados son solo vegetales y de embutido (el Entrepà de 6,50 € se borró el 2026-12-12). Cinco tipos con
          // precio; los ingredientes de cada uno van en `detalle`.
          id: "bocadillos-vegetales", nombre: t("Entrepans vegetals", "Bocadillos vegetales", "Salad sandwiches"), precio: null,
          variantes: [
            { nombre: t("Vegetal de tonyina", "Vegetal de atún", "Tuna salad"), precio: 4.50, alergenos: ["huevo", "pescado"],
              detalle: t("Tonyina, enciam, tomàquet, ou dur i maionesa.", "Atún, lechuga, tomate, huevo duro y mayonesa.", "Tuna, lettuce, tomato, hard-boiled egg and mayonnaise.") },
            { nombre: t("Vegetal de pollastre", "Vegetal de pollo", "Chicken salad"), precio: 5.00,
              detalle: t("Pollastre a la planxa, enciam, tomàquet i salsa de la casa.", "Pollo a la plancha, lechuga, tomate y salsa de la casa.", "Grilled chicken, lettuce, tomato and house sauce.") },
            { nombre: t("Vegetal d'alvocat", "Vegetal de aguacate", "Avocado salad"), precio: 5.50, alergenos: ["lacteos"],
              detalle: t("Alvocat, tomàquet, rúcula i formatge.", "Aguacate, tomate, rúcula y queso.", "Avocado, tomato, arugula and cheese.") },
            { nombre: t("Vegetal mediterrani", "Vegetal mediterráneo", "Mediterranean salad"), precio: 5.00, alergenos: ["lacteos"],
              detalle: t("Albergínia, pebrots rostits i formatge fos.", "Berenjena, pimientos asados y queso fundido.", "Aubergine, roasted peppers and melted cheese.") },
            { nombre: t("Vegetal Jana", "Vegetal Jana", "Jana salad"), precio: 5.95,
              detalle: t("Pollastre, alvocat i pastanaga ratllada.", "Pollo, aguacate y zanahoria rallada.", "Chicken, avocado and grated carrot.") }
          ],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Entrepà vegetal en pa de barra amb enciam, tomàquet, ceba vermella, cogombre, pastanaga i pebrot sobre un plat blanc",
                 "Bocadillo vegetal en pan de barra con lechuga, tomate, cebolla roja, pepino, zanahoria y pimiento sobre un plato blanco",
                 "Salad sandwich on a baguette with lettuce, tomato, red onion, cucumber, carrot and pepper on a white plate")
        },
        {
          // Nuevo (2026-12-12, Adam): bocadillos de embutido, todo halal («(halal)» en cada tipo). Cuatro tipos (datos de Adam; el «3@» del primer mensaje era 3 €).
          id: "bocadillos-embutido", nombre: t("Entrepans d'embotit", "Bocadillos de embutido", "Cold cuts sandwiches"), precio: null,
          variantes: [
            { nombre: t("Entrepà de fuet de gall dindi (halal)", "Bocadillo de fuet de pavo (halal)", "Turkey fuet sandwich (halal)"), precio: 3.00 },
            { nombre: t("Entrepà de xoriç (halal)", "Bocadillo de chorizo (halal)", "Chorizo sandwich (halal)"), precio: 3.00 },
            { nombre: t("Entrepà de pernil dolç i formatge (halal)", "Bocadillo de jamón dulce y queso (halal)", "Cooked ham and cheese sandwich (halal)"), precio: 3.50, alergenos: ["lacteos"] },
            { nombre: t("Entrepà de formatge (halal)", "Bocadillo de queso (halal)", "Cheese sandwich (halal)"), precio: 3.00, alergenos: ["lacteos"] }
          ],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Entrepà de pa de barra amb pernil dolç i formatge en un plat blanc",
                 "Bocadillo de pan de barra con jamón cocido y queso en un plato blanco",
                 "Baguette sandwich with cooked ham and cheese on a white plate")
        },
        {
          id: "bikini", nombre: "Bikini", precio: null,
          variantes: [
            { nombre: t("De la casa", "De la casa", "House"), precio: 4.95 },
            { nombre: t("Gall dindi i formatge", "Jamón de pavo y queso", "Turkey ham and cheese"), precio: 3.80, alergenos: ["lacteos"] },
            { nombre: t("Formatge", "Queso", "Cheese"), precio: 3.50, alergenos: ["lacteos"] }
          ],
          descripcion: t("El de la casa porta alvocat, tomàquet i rúcula.", "El de la casa lleva aguacate, tomate y rúcula.", "The house one comes with avocado, tomato and arugula."),
          alergenos: ["gluten"],
          webp: true,
          alt: t("Tres bikinis a la planxa en plats blancs: de tomàquet i mozzarella, de pernil dolç i formatge, i de formatge",
                 "Tres bikinis a la plancha en platos blancos: de tomate y mozzarella, de jamón y queso, y de queso",
                 "Three grilled bikini sandwiches on white plates: tomato and mozzarella, ham and cheese, and cheese")
        },
        {
          id: "taco-frances", nombre: t("Taco francès", "Taco francés", "French tacos"), precio: null,
          variantes: [
            { nombre: t("Pollastre", "Pollo", "Chicken"), precio: 7.00 },
            { nombre: t("Vedella", "Ternera", "Beef"), precio: 7.00 },
            { nombre: t("Mixt", "Mixto", "Mixed"), precio: 8.00 }
          ],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Taco francès tallat per la meitat, gratinat a la planxa, farcit de pollastre, formatge fos, enciam i tomàquet, en un plat amb patates fregides al fons",
                 "Taco francés cortado por la mitad, gratinado a la plancha, relleno de pollo, queso fundido, lechuga y tomate, en un plato con patatas fritas al fondo",
                 "French tacos cut in half, grilled on the plancha, filled with chicken, melted cheese, lettuce and tomato, on a plate with fries behind")
        },
        {
          id: "mini-pizzas", nombre: t("Mini-pizzes", "Mini-pizzas", "Mini pizzas"), precio: 2.00,
          descripcion: t("Mini-pizzes artesanes fetes a mà.", "Mini-pizzas artesanales hechas a mano.", "Handmade artisan mini pizzas."),
          alergenos: ["gluten"],
          webp: true,
          alt: t("Mini-pizza amb formatge fos, tomàquet, olives negres, pebrot i alfàbrega sobre una post de fusta",
                 "Mini-pizza con queso fundido, tomate, aceitunas negras, pimiento y albahaca sobre una tabla de madera",
                 "Mini pizza with melted cheese, tomato, black olives, pepper and basil on a wooden board")
        },
        {
          id: "pastela-brewat", nombre: t("Pastela i brewat", "Pastela y brewat", "Pastela and brewat"), precio: 3.50,
          alergenos: ["gluten"],
          webp: true,
          alt: t("Plat de fusta ple de brewats triangulars de pasta fil·lo daurada",
                 "Plato de madera lleno de brewats triangulares de masa filo dorada",
                 "Wooden dish full of triangular golden filo-pastry brewat")
        }
      ]
    },
    {
      id: "dulces", pagina: "dulces.html",
      nav: t("Dolços", "Dulces", "Sweets"),
      titulo: t("Dolços", "Dulces", "Sweets"), cursiva: "",
      meta: t("Magdalenes, bescuit de xocolata, pancakes, cheesecake i crep.",
              "Magdalenas, bizcocho de chocolate, pancakes, cheesecake y crepe.",
              "Muffins, chocolate sponge cake, pancakes, cheesecake and crêpe."),
      intro: t("Brioixeria i dolços de la casa.", "Bollería y dulces de la casa.", "Pastries and sweets made in-house."),
      platos: [
        {
          // Un solo producto con dos tipos (2026-12-11, clienta): normal 1,65 € e integral 1,95 €. Foto: la de las integrales.
          id: "magdalenas", nombre: t("Magdalenes", "Magdalenas", "Muffins"), precio: null,
          variantes: [
            { nombre: t("Normal", "Normal", "Regular"), precio: 1.65 },
            { nombre: t("Integral", "Integral", "Wholemeal"), precio: 1.95, alergenos: ["sesamo"] }
          ],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Quatre magdalenes integrals amb llavors de gira-sol, carbassa i sèsam en una safata de fusta",
                 "Cuatro magdalenas integrales con semillas de girasol, calabaza y sésamo en una bandeja de madera",
                 "Four wholemeal muffins with sunflower, pumpkin and sesame seeds on a wooden tray")
        },
        {
          id: "bizcocho-chocolate", nombre: t("Bescuit de xocolata", "Bizcocho de chocolate", "Chocolate sponge cake"), precio: 4.80,
          alergenos: ["gluten"],
          webp: true,
          alt: t("Bescuit de xocolata tallat en vuit porcions, cobert de xocolata i ametlla laminada, en un plat de vidre",
                 "Bizcocho de chocolate cortado en ocho porciones, cubierto de chocolate y almendra laminada, en un plato de cristal",
                 "Chocolate sponge cake cut into eight slices, covered in chocolate and flaked almonds, on a glass plate")
        },
        {
          id: "tortitas-pistacho", nombre: t("Pancakes de festuc", "Pancakes de pistacho", "Pistachio pancakes"), precio: 4.90,
          descripcion: t("Pancakes amb crema de festuc i festuc picat.",
                         "Pancakes con crema de pistacho y pistacho picado.",
                         "Pancakes with pistachio cream and chopped pistachio."),
          opciones: [{ nombre: "Nutella", alergenos: ["soja", "lacteos", "frutos-cascara"] }, { nombre: t("Festuc", "Pistacho", "Pistachio"), alergenos: ["frutos-cascara"] }],
          alergenos: ["gluten"],
          webp: true,
          alt: t("Pancakes apilats amb crema de festuc i festuc picat en un plat blanc, amb un bol de festucs al darrere",
                 "Tortitas apiladas con crema de pistacho y pistacho picado en un plato blanco, con un cuenco de pistachos detrás",
                 "Stacked pancakes with pistachio cream and chopped pistachio on a white plate, with a bowl of pistachios behind")
        },
        {
          id: "minidulces", nombre: t("Minidolços", "Minidulces", "Mini sweets"), precio: 1.65,
          descripcion: t("Assortit de minidolços. Preu per unitat.", "Surtido de minidulces. Precio por unidad.", "Assortment of mini sweets. Price per piece."),
          alergenos: ["gluten", "frutos-cascara"],
          webp: true,
          alt: t("Assortit de minidolços: pastissets rodons amb ametlla i rotllets de pasta de full amb pètals de rosa en safates de fusta",
                 "Surtido de minidulces: pastelitos redondos con almendra y rollitos de hojaldre con pétalos de rosa en bandejas de madera",
                 "Assortment of mini sweets: round pastries with almond and puff pastry rolls with rose petals on wooden trays")
        },
        {
          // Nuevo (2026-12-11): sin precio hasta que Adam lo pase (null = "Consultar"). Sabores: los que se ven en la foto
          // de la clienta (aprobadas/cheesecake.jpg). Desde las correcciones de la clienta (2026-12-11) lleva el aviso de disponibilidad.
          id: "cheesecake", nombre: "Cheesecake", precio: null,
          descripcion: t("Consulta al personal la disponibilitat.", "Consulta al personal la disponibilidad.", "Ask our staff about availability."),
          opciones: [t("Xocolata", "Chocolate", "Chocolate"), t("Fruits vermells", "Frutos rojos", "Red berries")],
          alergenos: ["gluten", "lacteos"],
          webp: true,
          alt: t("Quatre cheesecakes en paper de forn: un amb crema i encenalls de xocolata i tres amb melmelada i fruits vermells",
                 "Cuatro cheesecakes en papel de horno: uno con crema y virutas de chocolate y tres con mermelada y frutos rojos",
                 "Four cheesecakes in baking paper: one with chocolate cream and shavings and three with jam and red berries")
        },
        {
          // Nuevo (2026-12-11): nombre y precio en blanco en el encargo de Adam: «Crepe»; precio puesto después.
          id: "crepe", nombre: t("Crep", "Crepe", "Crêpe"), precio: 4.95,
          descripcion: t("Crep amb xocolata, plàtan, nata i fruits vermells.",
                         "Crepe con chocolate, plátano, nata y frutos rojos.",
                         "Crêpe with chocolate, banana, cream and red berries."),
          alergenos: ["gluten", "lacteos"],
          webp: true,
          alt: t("Crep doblegat en triangle amb xocolata per sobre, plàtan a rodanxes, nata, gerds, móra i nabiu en un plat blanc",
                 "Crepe doblada en triángulo con chocolate por encima, plátano en rodajas, nata, frambuesas, mora y arándano en un plato blanco",
                 "Crêpe folded into a triangle with chocolate on top, sliced banana, cream, raspberries, blackberry and blueberry on a white plate")
        }
      ]
    },
    {
      id: "bebidas", pagina: "bebidas.html",
      nav: t("Begudes", "Bebidas", "Drinks"),
      titulo: t("Begudes", "Bebidas", "Drinks"), cursiva: "",
      meta: t("Te marroquí, cafès i begudes calentes, batuts naturals i batuts especials com el Zah zah o el Drac vermell.",
              "Té marroquí, cafés y bebidas calientes, batidos naturales y batidos especiales como el Zah zah o el Dragón rojo.",
              "Moroccan tea, coffees and hot drinks, fresh shakes and special shakes like the Zah zah or the Red dragon."),
      intro: t("Te marroquí, cafès, begudes calentes, batuts naturals, refrescos i altres begudes.",
               "Té marroquí, cafés, bebidas calientes, batidos naturales, refrescos y otras bebidas.",
               "Moroccan tea, coffees, hot drinks, fresh shakes, soft drinks and other drinks."),
      // Bloques dentro de la sección (carta oficial de Jana): cada plato dice el suyo en "bloque".
      bloques: [
        { id: "calientes", titulo: t("Cafès i begudes", "Cafés y bebidas", "Coffees and"), cursiva: t("calentes", "calientes", "hot drinks"),
          nota: t("Suplement de gel: +0,20 €", "Suplemento de hielo: +0,20 €", "Ice supplement: +0,20 €") },
        { id: "naturales", titulo: t("Batuts", "Batidos", "Fresh"), cursiva: t("naturals", "naturales", "shakes") },
        { id: "especiales", titulo: t("Batuts", "Batidos", "Special"), cursiva: t("especials", "especiales", "shakes") },
        { id: "otras", titulo: t("Refrescos i", "Refrescos y", "Soft drinks and"), cursiva: t("altres begudes", "otras bebidas", "other drinks") }
      ],
      platos: [
        {
          id: "te-marroqui", nombre: t("Te marroquí", "Té marroquí", "Moroccan tea"), precio: 2.50, bloque: "calientes",
          descripcion: t("Te verd amb menta fresca, servit en tetera.", "Té verde con hierbabuena fresca, servido en tetera.", "Green tea with fresh mint, served in a teapot."),
          alergenos: [],
          webp: true, transparente: true,
          alt: t("Tetera plateada de te marroquí i got de te amb menta sobre un tapet brodat i una safata plateada",
                 "Tetera plateada de té marroquí y vaso de té con hierbabuena sobre un tapete bordado y una bandeja plateada",
                 "Silver Moroccan tea teapot and a glass of mint tea on an embroidered cloth and a silver tray")
        },
        {
          id: "batidos-cremosos", nombre: t("Lattes i frappés", "Lattes y frappés", "Lattes and frappés"), precio: 5.50, pendiente: true, bloque: "calientes",
          grupos: [
            { opcionesTitulo: "Lattes:", opciones: [
              "Chai latte",
              t("Vainilla", "Vainilla", "Vanilla"),
              t("Cúrcuma", "Cúrcuma", "Turmeric"),
              "Matcha",
              t("Especiat", "Spiced (especiado)", "Spiced"),
              "Red velvet",
              t("Matcha sense sucres afegits", "Matcha sin azúcares añadidos", "Matcha with no added sugar")
            ] },
            { opcionesTitulo: "Frappés:", opciones: [
              { nombre: t("Iogurt", "Yogur", "Yogurt"), alergenos: ["lacteos"] },
              t("Cafè", "Café", "Coffee"),
              t("Coco", "Coco", "Coconut"),
              t("Vainilla", "Vainilla", "Vanilla"),
              t("Cacau", "Cacao", "Cocoa"),
              t("Xocolata calenta", "Chocolate caliente", "Hot chocolate")
            ] }
          ],
          alergenos: [],
          webp: true, transparente: true,
          alt: t("Tres lattes i frappés en gots ondulats: frappé de cafè, matcha i cúrcuma",
                 "Tres lattes y frappés en vasos ondulados: frappé de café, matcha y cúrcuma",
                 "Three lattes and frappés in ribbed glasses: coffee frappé, matcha and turmeric")
        },
        { id: "cafe", nombre: t("Cafè sol", "Café solo", "Black coffee"), precio: 1.50, bloque: "calientes", alergenos: [] },
        { id: "cortado", nombre: t("Tallat", "Cortado", "Cortado"), precio: 1.60, bloque: "calientes", alergenos: ["lacteos"] },
        { id: "americano", nombre: t("Americà", "Americano", "Americano"), precio: 1.60, bloque: "calientes", alergenos: [] },
        { id: "capuchino", nombre: t("Capuccino", "Capuchino", "Cappuccino"), precio: 2.20, bloque: "calientes", alergenos: ["lacteos"] },
        { id: "cafe-bombon", nombre: t("Cafè bombó", "Café bombón", "Café bombón"), precio: 2.25, bloque: "calientes", alergenos: ["lacteos"] },
        { id: "carajillo", nombre: "Carajillo", precio: 2.55, bloque: "calientes", alergenos: [] },
        { id: "cortado-especial", nombre: t("Tallat especial", "Cortado especial", "Special cortado"), precio: 1.50, bloque: "calientes", pendiente: true, alergenos: [] },
        { id: "cafe-con-leche", nombre: t("Cafè amb llet", "Café con leche", "Coffee with milk"), precio: 1.90, bloque: "calientes", alergenos: ["lacteos"] },
        { id: "colacao", nombre: "ColaCao", precio: 2.00, bloque: "calientes", alergenos: [] },
        { id: "chocolate-taza", nombre: t("Xocolata a la tassa", "Chocolate a la taza", "Hot chocolate"), precio: 2.50, bloque: "calientes", alergenos: [] },
        { id: "vaso-leche", nombre: t("Got de llet", "Vaso de leche", "Glass of milk"), precio: 1.50, bloque: "calientes", alergenos: ["lacteos"] },
        { id: "batido-fresa-leche", nombre: t("Maduixa i llet", "Fresa y leche", "Strawberry and milk"), precio: 5.25, bloque: "naturales", alergenos: ["lacteos"] },
        { id: "batido-fresa-naranja", nombre: t("Maduixa i taronja", "Fresa y naranja", "Strawberry and orange"), precio: 5.50, bloque: "naturales", alergenos: [] },
        { id: "batido-fresa-platano-leche", nombre: t("Maduixa, plàtan i llet", "Fresa, plátano y leche", "Strawberry, banana and milk"), precio: 5.50, bloque: "naturales", alergenos: ["lacteos"] },
        { id: "batido-mango-naranja", nombre: t("Mango i taronja", "Mango y naranja", "Mango and orange"), precio: 5.75, bloque: "naturales", alergenos: [] },
        { id: "batido-aguacate-leche", nombre: t("Alvocat i llet", "Aguacate y leche", "Avocado and milk"), precio: 5.50, bloque: "naturales", alergenos: ["lacteos"] },
        { id: "batido-pina-mango-naranja", nombre: t("Pinya, mango i taronja", "Piña, mango y naranja", "Pineapple, mango and orange"), precio: 5.75, bloque: "naturales", alergenos: [] },
        { id: "batido-mango-platano-naranja", nombre: t("Mango, plàtan i taronja", "Mango, plátano y naranja", "Mango, banana and orange"), precio: 5.75, bloque: "naturales", alergenos: [] },
        { id: "batido-aguacate-platano-leche", nombre: t("Alvocat, plàtan i llet", "Aguacate, plátano y leche", "Avocado, banana and milk"), precio: 5.75, bloque: "naturales", alergenos: ["lacteos"] },
        { id: "batido-mango-fresa-naranja", nombre: t("Mango, maduixa i taronja", "Mango, fresa y naranja", "Mango, strawberry and orange"), precio: 5.75, bloque: "naturales", alergenos: [] },
        {
          id: "zumo-naranja", nombre: t("Suc de taronja", "Zumo de naranja", "Orange juice"), precio: 4.80, bloque: "naturales",
          alergenos: [],
          webp: true, transparente: true,
          alt: t("Suc de taronja natural en copa alta amb escalmot, una rodanxa de taronja a la vora i un grill al peu",
                 "Zumo de naranja natural en copa alta con pajita, una rodaja de naranja en el borde y un gajo al pie",
                 "Fresh orange juice in a tall glass with a straw, an orange slice on the rim and a wedge at the base")
        },
        {
          id: "tropical", nombre: "Tropical", precio: 5.75, bloque: "especiales",
          descripcion: t("Maduixa, pinya i taronja.", "Fresa, piña y naranja.", "Strawberry, pineapple and orange."),
          alergenos: []
        },
        {
          id: "pasion", nombre: t("Passió", "Pasión", "Passion"), precio: 6.25, bloque: "especiales",
          descripcion: t("Maracuià, mango i pinya.", "Maracuyá, mango y piña.", "Passion fruit, mango and pineapple."),
          alergenos: []
        },
        {
          id: "panache", nombre: "Panaché", precio: 5.75, bloque: "especiales",
          descripcion: t("Fruits vermells, pinya, mango i taronja.", "Frutos rojos, piña, mango y naranja.", "Red berries, pineapple, mango and orange."),
          alergenos: []
        },
        {
          id: "dragon-rojo", nombre: t("Drac vermell", "Dragón rojo", "Red dragon"), precio: 6.25, bloque: "especiales",
          descripcion: t("Pitaia, mango, pinya i taronja.", "Pitaya, mango, piña y naranja.", "Pitaya, mango, pineapple and orange."),
          alergenos: [],
          webp: true, transparente: true,
          alt: t("Batut Drac vermell de pitaia, de color fúcsia, en copa alta amb escalmot i fruits vermells amb menta al peu",
                 "Batido Dragón rojo de pitaya, de color fucsia, en copa alta con pajita y frutos rojos con hierbabuena al pie",
                 "Red dragon pitaya shake, fuchsia in colour, in a tall glass with a straw and red berries with mint at the base")
        },
        {
          id: "zah-zah", nombre: "Zah zah", precio: 7.95, bloque: "especiales",
          descripcion: t("Alvocat i fruits secs amb toppings de Kit Kat, Oreo, Kinder Bueno i fruita fresca.",
                         "Aguacate y frutos secos con toppings de Kit Kat, Oreo, Kinder Bueno y fruta fresca.",
                         "Avocado and nuts with Kit Kat, Oreo, Kinder Bueno and fresh fruit toppings."),
          alergenos: ["gluten", "soja", "lacteos", "frutos-cascara"],
          webp: true, transparente: true,
          alt: t("Zah zah en gerra de vidre amb fils de xocolata, nata, maduixa, mango, plàtan, fruits secs i una barreta de xocolata",
                 "Zah zah en jarra de cristal con hilos de chocolate, nata, fresa, mango, plátano, frutos secos y una barrita de chocolate",
                 "Zah zah in a glass jar with chocolate drizzle, cream, strawberry, mango, banana, nuts and a chocolate bar")
        },
        {
          id: "valenciano", nombre: t("Valencià", "Valenciano", "Valenciano"), precio: 4.75, bloque: "especiales",
          descripcion: t("Suc de taronja amb gelat de vainilla.", "Zumo de naranja con helado de vainilla.", "Orange juice with vanilla ice cream."),
          alergenos: ["lacteos"]
        },
        {
          id: "batido-al-gusto", nombre: t("Batut al gust", "Batido al gusto", "Shake of your choice"), precio: 6.25, bloque: "especiales",
          descripcion: t("Tres fruites a escollir amb base de llet o de suc de taronja.",
                         "Tres frutas a elegir con base de leche o zumo de naranja.",
                         "Three fruits of your choice with a milk or orange juice base."),
          opcionesTitulo: t("Base:", "Base:", "Base:"),
          opciones: [{ nombre: t("Llet", "Leche", "Milk"), alergenos: ["lacteos"] }, t("Suc de taronja", "Zumo de naranja", "Orange juice")],
          alergenos: []
        },
        {
          id: "batido-proteinas-chocolate", nombre: t("Batut de proteïnes de xocolata", "Batido de proteínas de chocolate", "Chocolate protein shake"), precio: 6.80, bloque: "especiales",
          alergenos: [],
          webp: true, transparente: true,
          alt: t("Batut de proteïnes de xocolata en copa alta amb escalmot i onces de xocolata al peu",
                 "Batido de proteínas de chocolate en copa alta con pajita y onzas de chocolate al pie",
                 "Chocolate protein shake in a tall glass with a straw and chocolate squares at the base")
        },
        {
          id: "refrescos", nombre: t("Refrescos", "Refrescos", "Soft drinks"), precio: 2.95, bloque: "otras",
          opciones: [
            "Coca-Cola", "Coca-Cola Zero",
            t("Fanta taronja", "Fanta naranja", "Fanta orange"),
            t("Fanta llimona", "Fanta limón", "Fanta lemon"),
            "Vichy Catalan", "Fuze Tea",
            t("Tònica", "Tónica", "Tonic water")
          ],
          alergenos: []
        },
        {
          id: "zumo-granini", nombre: t("Suc Granini", "Zumo Granini", "Granini juice"), precio: 2.15, bloque: "otras",
          opciones: [t("Pinya", "Piña", "Pineapple"), t("Préssec", "Melocotón", "Peach")],
          alergenos: []
        },
        { id: "agua-pequena", nombre: t("Aigua", "Agua", "Water"), precio: 1.50, bloque: "otras", alergenos: [] },
        { id: "cacaolat-cristal", nombre: t("Cacaolat de vidre", "Cacaolat de cristal", "Cacaolat (glass bottle)"), precio: 2.75, bloque: "otras", alergenos: ["lacteos"] },
        { id: "cacaolat-pequeno", nombre: t("Cacaolat petit", "Cacaolat pequeño", "Small Cacaolat"), precio: 2.00, bloque: "otras", alergenos: ["lacteos"] },
        { id: "estrella-damm", nombre: "Estrella Damm", precio: 3.00, bloque: "otras", alergenos: ["gluten"] },
        { id: "damm-lemon", nombre: "Damm Lemon", precio: 3.00, bloque: "otras", alergenos: ["gluten"] },
        { id: "estrella-damm-quinto", nombre: "Estrella Damm 1/5", precio: 2.25, bloque: "otras", alergenos: ["gluten"] },
        { id: "copa-vino", nombre: t("Copa de vi", "Copa de vino", "Glass of wine"), precio: 3.00, bloque: "otras", alergenos: ["sulfitos"] }
      ]
    }
  ]
};
