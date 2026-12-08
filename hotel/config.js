/*
  ============================================================
  CONFIGURACIÓN DEL HOTEL
  ------------------------------------------------------------
  Para usar este sistema con otro hotel, edita SOLO este archivo.
  Los textos que el huésped ve en dos idiomas van como { es: "...", en: "..." }.
  Las fechas de temporada van como "MM-DD" (mes-día) y se repiten cada año.
  Los precios van en la moneda indicada en `moneda`, sin símbolo.
  ============================================================
*/
window.HOTEL_CONFIG = {

  /* ---------- Marca ---------- */
  nombre: "Hotel Demo",
  // Ruta a un logo propio (SVG o PNG). Con null se dibuja la inicial del nombre.
  logo: "assets/logo.svg",
  lema: {
    es: "Hotel frente al mar con diez habitaciones y desayuno servido en la terraza.",
    en: "A seafront hotel with ten rooms and breakfast served on the terrace."
  },
  // Frase grande de la portada (12 a 40 palabras). La palabra entre * * se resalta.
  frase: {
    es: "Diez habitaciones, una piscina que mira al Pacífico y el desayuno en la terraza hasta las *diez* de la mañana.",
    en: "Ten rooms, a pool that faces the Pacific and breakfast on the terrace until *ten* in the morning."
  },
  // Prefijo de los códigos de reserva (ej. HD-7K3P9).
  prefijoCodigo: "HD",

  /* ---------- Colores y tipografía ---------- */
  colores: {
    fondo: "#f3f1ec",       // fondo general
    superficie: "#e6e2d9",  // tarjetas y bandas
    tinta: "#1d2530",       // texto principal
    tenue: "#3f4754",       // texto secundario (7:1 sobre el fondo)
    acento: "#2c5877",      // botones y enlaces
    acentoTexto: "#ffffff", // texto sobre el acento
    oscuro: "#1d2530"       // bandas oscuras y pie de página
  },
  tipografia: {
    titulos: '"Besley", Georgia, serif',
    texto: '"Albert Sans", system-ui, sans-serif',
    // Hoja de Google Fonts con las dos familias de arriba.
    googleFonts: "https://fonts.googleapis.com/css2?family=Besley:wght@400..600&family=Albert+Sans:wght@400..600&display=swap"
  },

  /* ---------- Contacto y ubicación ---------- */
  contacto: {
    whatsapp: "50300000000",          // solo dígitos, con código de país (503 = El Salvador)
    whatsappVisible: "+503 0000 0000",
    telefonoVisible: "+503 0000 0000",
    correo: "reservas@hotel-demo.example",
    direccion: {
      es: "Calle del Faro, Barrio El Puerto, La Libertad, El Salvador",
      en: "Calle del Faro, Barrio El Puerto, La Libertad, El Salvador"
    },
    // Texto que se busca en Waze y Google Maps. Si tienes coordenadas, ponlas en lat/lng.
    busquedaMapa: "La Libertad, El Salvador",
    lat: null,
    lng: null,
    comoLlegar: {
      es: "A 40 minutos del aeropuerto internacional por la carretera del litoral. Estacionamiento gratuito dentro del hotel.",
      en: "40 minutes from the international airport along the coastal highway. Free parking inside the hotel."
    },
    horarioRecepcion: { es: "Recepción abierta las 24 horas", en: "Front desk open 24 hours" }
  },

  /* ---------- Idioma ---------- */
  idiomaInicial: "es",           // "es" o "en": idioma con el que abre el sitio (el visitante puede cambiarlo)

  /* ---------- Dinero ---------- */
  moneda: "USD",
  idiomaMoneda: "es-SV",         // formato de números (es-SV muestra $1,234.50)
  impuestosIncluidos: true,
  redondearTarifas: true,       // redondea al dólar entero las tarifas con ajuste de temporada
  porcentajeAnticipo: 30,        // % que se cobra al reservar con tarjeta o transferencia

  /* ---------- Pagos ---------- */
  pagos: {
    tarjeta: true,
    transferencia: true,
    pagarEnHotel: true,          // false para ocultar "Pagar en el hotel"
    // Producción: URL de tu función de servidor que crea el Enlace de Pago de Wompi
    // (ver PRODUCCION.md y produccion/wompi-crear-enlace.ts). Vacía = pago simulado.
    urlFuncionPago: "",
    // Datos de ejemplo: sustituir por los reales del hotel.
    banco: {
      banco: "Banco de Ejemplo",
      titular: "Hotel Demo, S.A. de C.V.",
      tipoCuenta: { es: "Cuenta corriente", en: "Checking account" },
      numeroCuenta: "000-000000-0",
      referencia: { es: "Escribe tu código de reserva en el concepto.", en: "Write your booking code as the payment reference." }
    }
  },

  /* ---------- Políticas ---------- */
  politicas: {
    checkIn: "15:00",
    checkOut: "12:00",
    nochesMinimas: 1,
    nochesMaximas: 21,
    diasMaximosAntelacion: 365,
    lista: [
      {
        titulo: { es: "Entrada y salida", en: "Check-in and check-out" },
        texto: { es: "Entrada desde las 3 p. m. Salida hasta las 12 m. Puedes dejar tus maletas en recepción antes y después.", en: "Check-in from 3 p.m. Check-out by 12 noon. Luggage can be left at the front desk before and after." }
      },
      {
        titulo: { es: "Cancelación", en: "Cancellation" },
        texto: { es: "Cancelación gratuita hasta 7 días antes de la llegada: se devuelve el anticipo completo. Con menos de 7 días, el anticipo no se devuelve pero puedes cambiar la fecha una vez.", en: "Free cancellation up to 7 days before arrival: the full deposit is refunded. With less than 7 days, the deposit is not refunded but you can change the date once." }
      },
      {
        titulo: { es: "Anticipo y saldo", en: "Deposit and balance" },
        texto: { es: "Se paga un 30 % al reservar. El saldo se paga al llegar, en efectivo o con tarjeta.", en: "A 30% deposit is paid when booking. The balance is paid on arrival, in cash or by card." }
      },
      {
        titulo: { es: "Niños", en: "Children" },
        texto: { es: "Los niños menores de 4 años no pagan si duermen con sus padres. Cunas sin costo, bajo petición.", en: "Children under 4 stay free in their parents' bed. Cots free of charge on request." }
      },
      {
        titulo: { es: "Mascotas y humo", en: "Pets and smoking" },
        texto: { es: "No se admiten mascotas, salvo perros de asistencia. Habitaciones libres de humo.", en: "No pets, except assistance dogs. All rooms are non-smoking." }
      }
    ]
  },

  /* ---------- Habitaciones ----------
     Cada tipo tiene una o varias unidades (las habitaciones físicas, con su número).
     precio = tarifa por noche de temporada normal. capacidad.max = adultos + niños.
     amenidades: claves de la lista `amenidades` de abajo. */
  habitaciones: [
    {
      id: "jardin",
      nombre: { es: "Doble Jardín", en: "Garden Double" },
      descripcion: { es: "Planta baja, con salida directa al jardín y luz de la mañana.", en: "Ground floor, opening straight onto the garden, with morning light." },
      camas: { es: "1 cama queen", en: "1 queen bed" },
      metros: 24,
      capacidad: { adultos: 2, ninos: 1, max: 3 },
      precio: 85,
      unidades: ["101", "102", "103"],
      amenidades: ["aire", "wifi", "ducha", "tv", "cafetera"],
      fotos: ["hab-jardin", "bano", "detalle"]
    },
    {
      id: "familiar",
      nombre: { es: "Familiar", en: "Family Room" },
      descripcion: { es: "Dos camas y espacio para moverse, pensada para familias.", en: "Two beds and room to move, made for families." },
      camas: { es: "2 camas queen", en: "2 queen beds" },
      metros: 34,
      capacidad: { adultos: 4, ninos: 2, max: 5 },
      precio: 125,
      unidades: ["201", "202"],
      amenidades: ["aire", "wifi", "ducha", "tv", "refri"],
      fotos: ["hab-familiar", "bano", "detalle"]
    },
    {
      id: "madera",
      nombre: { es: "Superior Madera", en: "Superior Timber" },
      descripcion: { es: "Maderas cálidas, ventanal al patio interior y bata de baño.", en: "Warm timber, a picture window onto the courtyard and bathrobes." },
      camas: { es: "1 cama king", en: "1 king bed" },
      metros: 30,
      capacidad: { adultos: 2, ninos: 1, max: 3 },
      precio: 110,
      unidades: ["104", "105"],
      amenidades: ["aire", "wifi", "tina", "tv", "cafetera", "caja"],
      fotos: ["hab-madera", "tina", "detalle"]
    },
    {
      id: "mar",
      nombre: { es: "Suite Vista al Mar", en: "Sea View Suite" },
      descripcion: { es: "Segundo piso, puertas de vidrio de pared a pared hacia el océano.", en: "Second floor, wall-to-wall glass doors facing the ocean." },
      camas: { es: "1 cama king y sofá cama", en: "1 king bed and sofa bed" },
      metros: 42,
      capacidad: { adultos: 3, ninos: 1, max: 4 },
      precio: 165,
      unidades: ["301", "302"],
      amenidades: ["aire", "wifi", "balcon", "tina", "tv", "refri", "caja"],
      fotos: ["hab-mar", "tina", "bano"]
    },
    {
      id: "mirador",
      nombre: { es: "Suite Mirador", en: "Lookout Suite" },
      descripcion: { es: "La única con terraza privada en el último piso. Ideal para aniversarios.", en: "The only one with a private top-floor terrace. Made for anniversaries." },
      camas: { es: "1 cama king", en: "1 king bed" },
      metros: 48,
      capacidad: { adultos: 2, ninos: 0, max: 2 },
      precio: 210,
      unidades: ["303"],
      amenidades: ["aire", "wifi", "terraza", "tina", "tv", "refri", "caja", "cafetera"],
      fotos: ["hab-mirador", "tina", "terraza"]
    }
  ],

  amenidades: {
    aire: { es: "Aire acondicionado", en: "Air conditioning" },
    wifi: { es: "Wi-Fi", en: "Wi-Fi" },
    ducha: { es: "Ducha de lluvia", en: "Rain shower" },
    tina: { es: "Tina de baño", en: "Bathtub" },
    tv: { es: "Televisión", en: "TV" },
    cafetera: { es: "Cafetera", en: "Coffee maker" },
    refri: { es: "Minirefrigerador", en: "Mini fridge" },
    caja: { es: "Caja fuerte", en: "Safe" },
    balcon: { es: "Balcón", en: "Balcony" },
    terraza: { es: "Terraza privada", en: "Private terrace" }
  },

  /* ---------- Temporadas ----------
     ajuste = % sobre la tarifa normal (+25 sube 25 %, -15 baja 15 %).
     Si dos temporadas coinciden, manda la que aparece primero. */
  temporadas: [
    { id: "navidad", nombre: "Navidad y Año Nuevo", desde: "12-20", hasta: "01-06", ajuste: 30 },
    { id: "santa", nombre: "Semana Santa", desde: "03-29", hasta: "04-06", ajuste: 30 },
    { id: "agosto", nombre: "Fiestas de agosto", desde: "08-01", hasta: "08-07", ajuste: 20 },
    { id: "verde", nombre: "Temporada verde", desde: "09-01", hasta: "10-31", ajuste: -15 }
  ],

  /* ---------- Extras ----------
     modo: "persona_noche" (precio × personas × noches), "reserva" (una vez),
           "trayecto" (precio × trayectos: 0, 1 ida o 2 ida y vuelta). */
  extras: [
    {
      id: "desayuno", modo: "persona_noche", precio: 9,
      nombre: { es: "Desayuno en la terraza", en: "Breakfast on the terrace" },
      detalle: { es: "Por persona y noche. De 7 a 10 a. m.", en: "Per person per night. 7 to 10 a.m." }
    },
    {
      id: "traslado", modo: "trayecto", precio: 45,
      nombre: { es: "Traslado al aeropuerto", en: "Airport transfer" },
      detalle: { es: "Por trayecto, hasta 4 personas con equipaje.", en: "Per trip, up to 4 people with luggage." }
    },
    {
      id: "decoracion", modo: "reserva", precio: 35,
      nombre: { es: "Decoración especial", en: "Special decoration" },
      detalle: { es: "Flores, velas y una nota en la habitación al llegar.", en: "Flowers, candles and a note in the room on arrival." }
    }
  ],

  /* ---------- Contenido de la portada ---------- */
  fotoPortada: "portada",
  servicios: [
    { foto: "piscina", titulo: { es: "Piscina frente al mar", en: "Seafront pool" }, texto: { es: "Abierta de 7 a. m. a 9 p. m., con toallas y camastros.", en: "Open 7 a.m. to 9 p.m., with towels and loungers." } },
    { foto: "restaurante", titulo: { es: "Restaurante", en: "Restaurant" }, texto: { es: "Cocina del litoral y desayuno servido en la terraza.", en: "Coastal cooking and breakfast on the terrace." } },
    { foto: "terraza", titulo: { es: "Terraza y solario", en: "Terrace and sun deck" }, texto: { es: "Camastros con vista a la montaña para la tarde.", en: "Loungers facing the hills for the afternoon." } }
  ],
  serviciosLista: [
    { es: "Wi-Fi en todo el hotel", en: "Wi-Fi throughout" },
    { es: "Estacionamiento gratuito", en: "Free parking" },
    { es: "Recepción 24 horas", en: "24-hour front desk" },
    { es: "Traslado al aeropuerto", en: "Airport transfer" },
    { es: "Guarda equipaje", en: "Luggage storage" },
    { es: "Cunas bajo petición", en: "Cots on request" }
  ],
  preguntas: [
    { p: { es: "¿Cómo sé que mi reserva quedó confirmada?", en: "How do I know my booking is confirmed?" }, r: { es: "Al terminar ves tu código de reserva y recibes un correo. Si pagaste con transferencia, te confirmamos por WhatsApp cuando verifiquemos el comprobante.", en: "At the end you see your booking code and get an email. If you paid by bank transfer, we confirm by WhatsApp once we check the receipt." } },
    { p: { es: "¿Puedo llegar antes de las 3 p. m.?", en: "Can I arrive before 3 p.m.?" }, r: { es: "Sí, puedes dejar tus maletas y usar la piscina. La habitación se entrega a las 3 p. m., o antes si ya está lista.", en: "Yes, leave your bags and use the pool. The room is ready at 3 p.m., or earlier if it is free." } },
    { p: { es: "¿El precio incluye impuestos?", en: "Are taxes included?" }, r: { es: "Sí. El total que ves al reservar es el que pagas; no hay cargos al llegar.", en: "Yes. The total you see when booking is what you pay; nothing is added on arrival." } },
    { p: { es: "¿Puedo cambiar las fechas?", en: "Can I change the dates?" }, r: { es: "Escríbenos por WhatsApp con tu código. Si hay disponibilidad, cambiamos las fechas sin costo hasta 7 días antes.", en: "Message us on WhatsApp with your code. If rooms are free, we change the dates at no cost up to 7 days before." } },
    { p: { es: "¿Aceptan niños?", en: "Do you accept children?" }, r: { es: "Sí. Cada habitación indica cuántas personas caben; los menores de 4 años no pagan si duermen con sus padres.", en: "Yes. Each room shows how many people fit; under-4s stay free in their parents' bed." } }
  ],

  /* ---------- Datos ----------
     proveedor: "local" guarda todo en este navegador (modo demo).
     Para producción: "supabase" y completar url y anonKey (ver PRODUCCION.md). */
  datos: {
    proveedor: "local",
    supabase: { url: "", anonKey: "" },
    modoDemo: true            // muestra el banner y el botón "Reiniciar demo"
  },

  /* ---------- Panel de administración (solo demo) ---------- */
  adminDemo: { usuario: "demo", contrasena: "demo" },

  /* ---------- Créditos de las fotos de muestra ---------- */
  creditoFotos: "Fotos de muestra: Unsplash (Licencia Unsplash)."
};
