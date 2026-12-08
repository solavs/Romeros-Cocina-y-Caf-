// ============================================================
// Supabase Edge Function: crea un "Enlace de Pago" de Wompi El Salvador
// para el anticipo de una reserva.  El sitio NO carga este archivo.
//
// Publicar:
//   supabase functions new wompi-crear-enlace   (y pegar este archivo como index.ts)
//   supabase secrets set WOMPI_APP_ID=... WOMPI_API_SECRET=... SITIO_URL=https://tu-dominio/
//   supabase functions deploy wompi-crear-enlace --no-verify-jwt
// Luego en config.js:  pagos.urlFuncionPago = "https://<proyecto>.supabase.co/functions/v1/wompi-crear-enlace"
//
// El App ID y el API Secret viven SOLO aquí, como secretos del servidor.
// Revisa los nombres de campos contra la documentación vigente de Wompi
// (docs.wompi.sv) antes de salir a producción.
// ============================================================
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("SITIO_URL")?.replace(/\/$/, "") ?? "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return new Response("Método no permitido", { status: 405, headers: cors });

  const { reservaId } = await req.json().catch(() => ({}));
  if (!reservaId) return json({ error: "Falta reservaId" }, 400);

  // 1. Leer la reserva con la clave de servicio: el monto sale de la base, nunca del navegador.
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: fila, error } = await db.from("reservas").select("id, datos").eq("id", reservaId).single();
  if (error || !fila) return json({ error: "Reserva no encontrada" }, 404);
  const r = fila.datos;
  if (r.estado !== "pendiente_pago" || r.metodo !== "tarjeta") return json({ error: "La reserva no espera un pago con tarjeta" }, 409);

  // 2. Token de Wompi (OAuth client_credentials).
  const tk = await fetch("https://id.wompi.sv/connect/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: Deno.env.get("WOMPI_APP_ID")!,
      client_secret: Deno.env.get("WOMPI_API_SECRET")!,
      audience: "wompi_api",
    }),
  });
  if (!tk.ok) return json({ error: "No se pudo autenticar con Wompi" }, 502);
  const { access_token } = await tk.json();

  // 3. Crear el Enlace de Pago por el anticipo.
  const sitio = Deno.env.get("SITIO_URL")!.replace(/\/$/, "");
  const funciones = Deno.env.get("SUPABASE_URL")!.replace(/\/$/, "") + "/functions/v1";
  const enlace = await fetch("https://api.wompi.sv/EnlacePago", {
    method: "POST",
    headers: { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      identificadorEnlaceComercio: r.codigo,          // vuelve en el webhook
      monto: Number(r.anticipo),
      nombreProducto: `Anticipo reserva ${r.codigo}`,
      formaPago: { permitirTarjetaCreditoDebido: true, permitirPagoConPuntoAgricola: false, permitirPagoEnCuotasAgricola: false },
      configuracion: {
        urlRedirect: `${sitio}/?pago=wompi&codigo=${encodeURIComponent(r.codigo)}`,
        urlWebhook: `${funciones}/wompi-webhook`,
        notificarTransaccionCliente: true,
      },
    }),
  });
  if (!enlace.ok) return json({ error: "Wompi no creó el enlace" }, 502);
  const { urlEnlace, idEnlace } = await enlace.json();

  // 4. Guardar la referencia del enlace en la reserva.
  await db.from("reservas").update({
    datos: { ...r, wompi: { idEnlace }, historial: [...(r.historial ?? []), { fecha: new Date().toISOString(), texto: "Enlace de pago Wompi creado" }] },
  }).eq("id", reservaId);

  return json({ urlEnlace });
});

function json(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
