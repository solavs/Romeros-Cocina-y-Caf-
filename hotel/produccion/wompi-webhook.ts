// ============================================================
// Supabase Edge Function: recibe el aviso de Wompi cuando se paga
// un Enlace de Pago y confirma la reserva.  El sitio NO carga este archivo.
//
// Publicar:
//   supabase functions new wompi-webhook   (y pegar este archivo como index.ts)
//   supabase functions deploy wompi-webhook --no-verify-jwt
// Usa los mismos secretos que wompi-crear-enlace (WOMPI_API_SECRET).
//
// Wompi firma el cuerpo con HMAC-SHA256 usando tu API Secret y envía la
// firma en el encabezado "wompi_hash". Sin firma válida no se toca nada.
// Revisa los nombres de campos contra la documentación vigente de Wompi.
// ============================================================
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Método no permitido", { status: 405 });
  const cuerpo = await req.text();

  // 1. Verificar la firma.
  const firma = req.headers.get("wompi_hash") ?? "";
  const clave = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(Deno.env.get("WOMPI_API_SECRET")!),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const calculada = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(cuerpo))))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!firma || firma.toLowerCase() !== calculada) return new Response("Firma inválida", { status: 401 });

  const aviso = JSON.parse(cuerpo);
  const codigo = aviso?.EnlacePago?.IdentificadorEnlaceComercio;
  const aprobada = aviso?.ResultadoTransaccion === "ExitosaAprobada";
  if (!codigo) return new Response("Sin código", { status: 400 });

  // 2. Buscar la reserva por su código y confirmarla con el pago registrado.
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: filas } = await db.from("reservas").select("id, datos").eq("datos->>codigo", codigo).limit(1);
  const fila = filas?.[0];
  if (!fila) return new Response("Reserva no encontrada", { status: 404 });
  const r = fila.datos;
  const ahora = new Date().toISOString();

  if (!aprobada) {
    await db.from("reservas").update({
      datos: { ...r, historial: [...(r.historial ?? []), { fecha: ahora, texto: "Wompi: pago no aprobado" }] },
    }).eq("id", fila.id);
    return new Response("ok");
  }
  if ((r.pagos ?? []).some((p: { referencia?: string }) => p.referencia === aviso.IdTransaccion)) return new Response("ok"); // aviso repetido

  await db.from("reservas").update({
    datos: {
      ...r,
      estado: "confirmada",
      pagos: [...(r.pagos ?? []), {
        id: "p-" + Date.now(), monto: Number(aviso.Monto ?? r.anticipo), metodo: "tarjeta",
        fecha: ahora.slice(0, 10), referencia: aviso.IdTransaccion, nota: "Anticipo en línea (Wompi)",
      }],
      historial: [...(r.historial ?? []), { fecha: ahora, texto: "Wompi: anticipo pagado, reserva confirmada" }],
    },
  }).eq("id", fila.id);

  // 3. Aquí se envía el correo de confirmación (ver PRODUCCION.md, "Correos").
  return new Response("ok");
});
