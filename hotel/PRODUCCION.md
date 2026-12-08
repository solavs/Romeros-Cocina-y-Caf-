# Pasar a producción

The demo saves everything in the visitor's browser and simulates payments. For a real hotel you need four things:

1. **A shared database** (Supabase), so the owner and the website see the same bookings.
2. **Real card payments** (Wompi El Salvador, "Enlace de Pago").
3. **Confirmation emails** sent by a service such as Resend or SendGrid.
4. **A custom domain.**

The site's code is ready for this. The interface (`js/storage.js`) and the payment function (`js/pagos.js`) have production branches already written. Configuration goes in `config.js`; the server functions go in Supabase.

> Golden rule: **no secret key goes in the frontend.** That covers Wompi's App ID and API Secret, Supabase's `service_role` key and the email service's API key. Everything in `config.js` can be read by anyone. Only Supabase's public `anonKey` goes there, and the access rules protect the data.

---

## 1. Datos con Supabase

### 1.1 Crear el proyecto

1. Create a project at [supabase.com](https://supabase.com). Choose the region closest to El Salvador (for example, `us-east-1`).
2. Open **SQL Editor → New query**, paste the full contents of [`produccion/supabase.sql`](produccion/supabase.sql) and press **Run**. That script creates:
   - the tables `reservas`, `clientes`, `bloqueos` and `ajustes`, each row stored as `{ id, datos jsonb }`;
   - an **exclusion constraint** (`btree_gist`) that makes it impossible to save two active bookings for the same room on overlapping nights. Two people booking the last room at the same second cannot both get it: the database rejects the second, and the site sends that guest back to choose a room;
   - the `reservas_publicas` view: visitors only see which rooms are occupied and on which dates, never names, phone numbers or amounts;
   - the access rules (RLS):
     - staff can do everything;
     - visitors can only read rates and blocked dates, and **create** pending bookings (they cannot confirm a booking themselves or read other people's);
   - the private `comprobantes` bucket for transfer receipts.
3. Under **Project Settings → API**, copy the **Project URL** and the **anon public key** into `config.js`:

```js
datos: {
  proveedor: "supabase",
  supabase: { url: "https://xxxx.supabase.co", anonKey: "eyJ..." },
  modoDemo: false
}
```

### 1.2 Usuarios del personal

The admin panel uses Supabase Auth when `proveedor` is `"supabase"`. Each employee signs in with their **email** and password.

1. Under **Authentication → Users → Add user**, create each employee with an email and password.
2. Copy their `UUID` and authorize them as staff in the SQL Editor:
   ```sql
   insert into personal (user_id) values ('00000000-0000-0000-0000-000000000000');
   ```
3. Under **Authentication → Providers → Email**, turn off public sign-up so nobody else can create an account.

### 1.3 Cargar tarifas y temporadas

In production there is no sample data. The first time, sign in to the panel, open **Habitaciones** and press **Guardar** on rates and seasons. That copies the values from `config.js` to the database.

### 1.4 Reservas pendientes que nunca se pagan

A web booking paid by card stays "pendiente de pago" until Wompi confirms it. To free the room if the guest abandons payment:

- Enable the `pg_cron` extension.
- Uncomment the block at the end of `supabase.sql`. It cancels these bookings after 2 hours.

Bank transfer and pay-at-the-hotel bookings are left for the staff to decide.

---

## 2. Pagos con Wompi El Salvador (Enlace de Pago)

### Cómo funciona

```
Huésped ──(1) reserva "pendiente de pago"──▶ Supabase
   │
   └─(2) pagarConPasarela() ──▶ función wompi-crear-enlace ──(3) token + Enlace de Pago──▶ Wompi
                                         │                                    │
   ◀──────────(4) redirige a la página de pago de Wompi ◀───────────────────┘
   │
   └─(5) paga en Wompi ──▶ Wompi avisa a wompi-webhook ──(6) "confirmada" + pago──▶ Supabase
   └─(7) Wompi lo devuelve a index.html?pago=wompi&codigo=HD-XXXXX (aviso de "pago recibido")
```

- The card details are typed **on Wompi's page**, not on the hotel's site.
- The amount is read from the database by the server function, not from the browser.
- Only the webhook, with a valid signature, confirms the booking.
- The site already does steps 1, 2, 4 and 7 when `pagos.urlFuncionPago` is filled in (`js/pagos.js` and `finalizar()` in `js/sitio.js`).

### Pasos

1. Sign up as a merchant at [wompi.sv](https://wompi.sv). In the panel, create an **application** to get the **App ID** and the **API Secret**.
2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and log in (`supabase login`, `supabase link`).
3. Create both functions and paste in the example files:
   - `supabase functions new wompi-crear-enlace`: copy [`produccion/wompi-crear-enlace.ts`](produccion/wompi-crear-enlace.ts) into its `index.ts`.
   - `supabase functions new wompi-webhook`: copy [`produccion/wompi-webhook.ts`](produccion/wompi-webhook.ts) into its `index.ts`.
4. Store the secrets **on the server**:
   ```bash
   supabase secrets set WOMPI_APP_ID=tu_app_id WOMPI_API_SECRET=tu_api_secret SITIO_URL=https://www.tu-hotel.com
   ```
5. Deploy the functions:
   ```bash
   supabase functions deploy wompi-crear-enlace --no-verify-jwt
   supabase functions deploy wompi-webhook --no-verify-jwt
   ```
6. In `config.js`:
   ```js
   pagos: { tarjeta: true, …, urlFuncionPago: "https://xxxx.supabase.co/functions/v1/wompi-crear-enlace" }
   ```
7. Test in Wompi's **test mode** before you go live:
   - an approved payment should leave the booking "Confirmada", with the payment recorded in the panel;
   - a declined payment should leave it "Pendiente de pago", with a note in the history.

> Field names in Wompi's API (`identificadorEnlaceComercio`, `urlWebhook`, `ResultadoTransaccion`…) and the signature header (`wompi_hash`) are written to match Wompi El Salvador's public documentation. **Check them against [docs.wompi.sv](https://docs.wompi.sv)** when you connect, because providers change versions.

If the hotel does not want to charge by card yet, set `pagos.tarjeta: false` and it keeps bank transfer and pay at the hotel only.

---

## 3. Envío de correos

The confirmation screen shows a **preview** of the email the guest would receive. In production it is sent from the server, never from the browser, so the email service's key stays out of view.

Recommended: [Resend](https://resend.com). It is simple and its free tier covers a small hotel; SendGrid or Postmark work the same way.

1. In Resend, verify the hotel's domain (it gives you DNS records to add) and create an API key.
2. Store the key as a Supabase secret: `supabase secrets set RESEND_API_KEY=re_...`
3. Create an `enviar-correo` function:

```ts
// supabase/functions/enviar-correo/index.ts
Deno.serve(async (req) => {
  const { record } = await req.json();            // la reserva nueva o actualizada
  const r = record.datos;
  if (!r?.cliente?.correo) return new Response("sin correo");
  const asunto = r.estado === "confirmada" ? `Reserva confirmada ${r.codigo}` : `Recibimos tu reserva ${r.codigo}`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Hotel <reservas@tu-hotel.com>",
      to: r.cliente.correo,
      subject: asunto,
      html: `<p>Hola ${r.cliente.nombre},</p><p>Tu reserva <b>${r.codigo}</b> del ${r.llegada} al ${r.salida} está ${r.estado.replace("_", " ")}.</p>`
    })
  });
  return new Response("ok");
});
```

4. Under **Database → Webhooks**, create a webhook on the `reservas` table for **Insert** and **Update** that calls `enviar-correo`. That sends one email when a booking is created and another when it is confirmed. To avoid duplicates, compare `record.estado` with `old_record.estado`.
5. Use the email preview in `js/sitio.js` (the `paso6` function) as the template, so the guest receives exactly what they saw.

Optional: also notify the hotel by WhatsApp using the WhatsApp Business API or a service such as Twilio, from the same function.

---

## 4. Dominio propio

With GitHub Pages:

1. Buy the domain (for example at Namecheap, Cloudflare or a local provider).
2. In the repository: **Settings → Pages → Custom domain**, type `www.tu-hotel.com` and save. GitHub creates a `CNAME` file in the root of what it publishes.
3. Add these at your domain provider's DNS:
   - `CNAME` record: `www` → `<user>.github.io`
   - for the bare domain (`tu-hotel.com`), `A` records to GitHub Pages' IPs: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
4. Once the certificate is active, turn on **Enforce HTTPS**.
5. If the site lives in the `hotel/` folder, either move its contents to the root of the repository or create a dedicated repository for the hotel, so the address is `https://www.tu-hotel.com/` and not `/hotel/`.
6. Update the new address in:
   - `index.html`: `og:url`, `og:image`, `canonical`;
   - Supabase: the `SITIO_URL` secret, plus **Authentication → URL Configuration**;
   - Wompi: the allowed domain.

---

## Lista final antes de abrir

- [ ] `config.js`: real name, contact details, bank account, prices, seasons and policies; `modoDemo: false`.
- [ ] Hotel photos in `assets/img/` and `assets/share.jpg`; real logo and favicon.
- [ ] `index.html`: title, description and `og` tags with the real domain.
- [ ] Supabase: script run, staff users created, public sign-up turned off.
- [ ] Wompi: one test payment approved and one declined, with the webhook confirming.
- [ ] Emails: a test booking delivers the email to the inbox (not spam).
- [ ] Domain with HTTPS, and the link tested in WhatsApp (photo and title show up).
- [ ] Review the cancellation policy and the deposit with the hotel's accountant or lawyer.
