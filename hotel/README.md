# Sistema de reservas para hotel (demo sin marca)

This is a working demo you can show clients. It has two parts:

- A **public site** where guests check real availability and book in 6 steps.
- An **admin panel** where the owner manages everything from a phone.

It runs as is on GitHub Pages: plain HTML, CSS and JavaScript, with no build step and relative paths only.

- Public site: `index.html`
- Admin panel: `admin/` (demo login **demo / demo**)
- Today the data lives in the visitor's own browser, in *modo demo*. Nothing is charged.
- To connect a real database, real payments and real email, read [PRODUCCION.md](PRODUCCION.md).

## Estructura de archivos

```
hotel/
├── index.html              Sitio público (portada, habitaciones, flujo de reserva, secciones)
├── config.js               TODO lo del negocio: nombre, colores, contacto, habitaciones, precios…
├── favicon.svg
├── admin/
│   └── index.html          Panel de administración
├── css/
│   ├── base.css            Tokens, botones, campos, estados, avisos (compartido)
│   ├── sitio.css           Estilos del sitio público
│   └── admin.css           Estilos del panel
├── js/
│   ├── storage.js          Capa de datos (localStorage hoy, Supabase mañana)
│   ├── core.js             Fechas, precios, temporadas, disponibilidad, datos de ejemplo
│   ├── pagos.js            pagarConPasarela(): simulación hoy, Wompi en producción
│   ├── i18n.js             Textos en español e inglés
│   ├── sitio.js            Lógica del sitio y del flujo de reserva
│   └── admin.js            Lógica del panel
├── assets/
│   ├── logo.svg            Logo de muestra
│   ├── share.jpg           Imagen para WhatsApp/redes (1200×630)
│   ├── img/                Fotos de muestra en .webp (800 y 1600 px)
│   ├── motion/             Entrada animada de la portada
│   └── moments/            Frase que se ilumina al leer
└── produccion/             NO lo carga el sitio: material para pasar a producción
    ├── supabase.sql        Tablas, reglas de acceso y bloqueo de reservas cruzadas
    ├── wompi-crear-enlace.ts   Función de servidor: crea el Enlace de Pago
    └── wompi-webhook.ts        Función de servidor: confirma la reserva al pagarse
```

## Cómo cambiar config.js para otro hotel

Everything about the business is in `config.js`. Open it in any text editor and change these sections from top to bottom:

| Section | What to change |
|---|---|
| `nombre`, `logo`, `lema`, `frase` | Hotel name, logo path (`null` shows the first letter of the name), short pitch, and the large sentence. In `frase`, the word between `*asterisks*` is the one highlighted. |
| `colores`, `tipografia` | Palette (background, text, accent…) and the Google Fonts. |
| `contacto` | WhatsApp **with country code and no "+" sign** (e.g. `50371234567`), visible phone, email, address, how to get there, front-desk hours. |
| `moneda`, `porcentajeAnticipo` | Currency (USD) and the deposit percentage (30). |
| `pagos` | Turn card, bank transfer and pay at the hotel on or off. Enter the hotel's **real** bank details. |
| `politicas` | Check-in and check-out times, maximum nights, and the policy texts. |
| `habitaciones` | Each room type: name, description, capacity, beds, size, amenities, nightly price, photos and **physical units** (`unidades: ["101", "102"]`). Availability is counted per unit. |
| `temporadas` | Date ranges (`"12-20"` to `"01-06"`) with a percentage up or down. |
| `extras` | Breakfast, transfer and decoration: price and how each is charged. |
| `servicios`, `serviciosLista`, `preguntas` | The services and FAQ sections. |
| `datos` | `proveedor: "local"` (demo) or `"supabase"` (production). `modoDemo: false` hides the demo banner and the "Reiniciar demo" button. |

Each text has an `es` and an `en` version. If you only fill in Spanish, the English view shows Spanish.

**Three things outside config.js also need changing**, because WhatsApp, Google and Facebook read the HTML without running JavaScript:

1. In `index.html`, update `<title>`, `<meta name="description">`, the `og:*` tags, and `<link rel="canonical">`. The `og:image` and `og:url` must be full URLs (`https://…`) pointing to the new address.
2. Replace `assets/share.jpg` with a 1200×630 photo of the hotel, `assets/logo.svg` with the real logo, and `favicon.svg`.
3. Replace the sample photos in `assets/img/`. Keep the same names, or change the names in `config.js`. Use webp at 800 px and 1600 px wide.

The sample data (bookings with fictitious names) is generated automatically in each browser the first time it opens. To start over, use "Reiniciar demo" in the footer or in the panel.

## Cómo publicarlo en GitHub Pages

1. Upload the `hotel/` folder to a GitHub repository, as is. It can be the root of the repository or a subfolder.
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, pick the branch (`main`) and the `/ (root)` folder, then save.
3. After a minute the site is at `https://<user>.github.io/<repository>/hotel/`. The panel is at `…/hotel/admin/`.
4. Update the `og:image`, `og:url` and `canonical` tags in `index.html` with that address.
5. Test the WhatsApp preview by pasting the link into a chat. If the old preview still shows, add `?v=2` to the end of the link.

Using your own domain is covered in [PRODUCCION.md](PRODUCCION.md#4-dominio-propio).

## Probar el flujo

- **Approved card:** `4242 4242 4242 4242`, any future expiry date and any CVC.
- **Declined card:** `4000 0000 0000 0002`.
- **Bank transfer:** upload any image as the receipt. The booking shows as "Pendiente de verificar" in the panel, where you can verify it with one click.
- **Admin panel:** user `demo`, password `demo`. The panel shows these credentials on screen.

## Fotos de muestra

All are stand-in photos from Unsplash (Unsplash License). They must be replaced with the hotel's own photos:

| Archivo | Foto Unsplash (id) |
|---|---|
| portada, share.jpg | photo-1520250497591-112f2f40a3f4 |
| hab-jardin | photo-1522771739844-6a9f6d5f14af |
| hab-familiar | photo-1595576508898-0ad5c879a061 |
| hab-madera | photo-1611892440504-42a792e24d32 |
| hab-mar | photo-1582719478250-c89cae4dc85b |
| hab-mirador | photo-1596394516093-501ba68a0ba6 |
| bano | photo-1584622650111-993a426fbf0a |
| tina | photo-1507652313519-d4e9174996dd |
| detalle | photo-1496417263034-38ec4f0b665a |
| restaurante | photo-1414235077428-338989a2e8c0 |
| piscina | photo-1566073771259-6a8506099945 |
| terraza | photo-1445019980597-93fa8acb246c |
| atardecer | photo-1561501900-3701fa6a0864 |
