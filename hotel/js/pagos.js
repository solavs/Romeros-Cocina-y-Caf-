/*
  ============================================================
  PAGOS CON TARJETA
  ------------------------------------------------------------
  Hoy (modo demo) el cobro se simula aquí mismo:
    4242 4242 4242 4242  -> aprobado
    4000 0000 0000 0002  -> rechazado (fondos insuficientes)
    cualquier otra tarjeta con formato válido -> aprobado

  PRODUCCIÓN CON WOMPI EL SALVADOR (ver PRODUCCION.md):
    1. El navegador llama a TU función de servidor (Supabase Edge Function,
       Netlify/Vercel Function, etc.) con el código de reserva y el monto.
    2. La función, con el App ID y el API Secret guardados como secretos del
       servidor, pide un token a Wompi y crea un "Enlace de Pago".
    3. La función devuelve la URL del enlace y el navegador redirige al huésped.
    4. Wompi avisa a tu servidor (webhook) cuando el pago se aprueba, y el
       servidor marca la reserva como "confirmada" y registra el pago.
  El App ID y el API Secret NUNCA van en este archivo ni en config.js.
  En producción el huésped escribe los datos de su tarjeta en la página de
  Wompi, no en este sitio.
  ============================================================
*/
(function () {
  const TARJETAS_PRUEBA = { "4242424242424242": "aprobada", "4000000000000002": "rechazada" };

  function luhn(num) {
    let s = 0, doble = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let d = +num[i];
      if (doble) { d *= 2; if (d > 9) d -= 9; }
      s += d; doble = !doble;
    }
    return s % 10 === 0;
  }

  /* Valida el formulario de tarjeta. Devuelve { campo: "mensaje" } con los errores. */
  function validarTarjeta({ numero, nombre, vence, cvc }, t) {
    const e = {};
    const n = String(numero || "").replace(/\D/g, "");
    if (n.length < 13 || n.length > 19 || !luhn(n)) e.numero = t("pago.err.numero");
    if (String(nombre || "").trim().length < 3) e.nombre = t("pago.err.nombre");
    const m = String(vence || "").match(/^(\d{2})\s*\/\s*(\d{2})$/);
    if (!m || +m[1] < 1 || +m[1] > 12) e.vence = t("pago.err.vence");
    else {
      const fin = new Date(2000 + +m[2], +m[1], 0, 23, 59);
      if (fin < new Date()) e.vence = t("pago.err.vencida");
    }
    if (!/^\d{3,4}$/.test(String(cvc || ""))) e.cvc = t("pago.err.cvc");
    return e;
  }

  /*
    pagarConPasarela({ reserva, monto, tarjeta }) -> Promise<{ aprobado, referencia, mensaje }>
    Es la ÚNICA función que el resto del sitio usa para cobrar.
  */
  /* true cuando hay base de datos real y función de pago configurada (producción). */
  function esReal() {
    const C = window.HOTEL_CONFIG;
    return C.datos.proveedor !== "local" && !!C.pagos.urlFuncionPago;
  }

  async function pagarConPasarela({ reserva, monto, tarjeta }) {
    const C = window.HOTEL_CONFIG;
    if (esReal()) {
      // ----- PRODUCCIÓN: crear Enlace de Pago Wompi desde el servidor -----
      const r = await fetch(C.pagos.urlFuncionPago, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservaId: reserva.id, codigo: reserva.codigo, monto, correo: reserva.cliente.correo, nombre: reserva.cliente.nombre })
      });
      if (!r.ok) return { aprobado: false, mensaje: "No se pudo iniciar el pago. Intenta de nuevo." };
      const { urlEnlace } = await r.json();
      window.location.href = urlEnlace; // el huésped paga en Wompi y vuelve a la página de confirmación
      return new Promise(() => {});
    }
    // ----- DEMO: simulación local -----
    await new Promise((ok) => setTimeout(ok, 1800));
    const n = String(tarjeta.numero).replace(/\D/g, "");
    if (TARJETAS_PRUEBA[n] === "rechazada") return { aprobado: false, mensaje: "rechazada" };
    return { aprobado: true, referencia: "DEMO-" + Date.now().toString(36).toUpperCase().slice(-8), ultimos: n.slice(-4) };
  }

  /* Marca de la tarjeta por sus primeros dígitos (solo para mostrar). */
  function marca(num) {
    const n = String(num || "").replace(/\D/g, "");
    if (/^4/.test(n)) return "Visa";
    if (/^(5[1-5]|2[2-7])/.test(n)) return "Mastercard";
    if (/^3[47]/.test(n)) return "American Express";
    return "";
  }

  window.Pagos = { pagarConPasarela, validarTarjeta, marca, luhn, esReal };
  window.pagarConPasarela = pagarConPasarela;
})();
