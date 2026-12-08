/*
  Núcleo compartido por el sitio público y el panel:
  tema, fechas, dinero, tarifas, disponibilidad, códigos, calendario (.ics),
  mensaje de WhatsApp y datos de ejemplo de la demo.
  Lee la configuración de config.js y los datos solo a través de window.Datos (storage.js).
*/
(function () {
  const C = window.HOTEL_CONFIG;
  const HD = (window.HD = window.HD || {});
  HD.cfg = C;

  /* ---------- Tema (colores y fuentes de config.js) ---------- */
  (function aplicarTema() {
    const r = document.documentElement.style, k = C.colores || {};
    const mapa = { fondo: "--bg", superficie: "--surface", tinta: "--ink", tenue: "--muted", acento: "--accent", acentoTexto: "--accent-ink", oscuro: "--dark" };
    Object.keys(mapa).forEach((n) => { if (k[n]) r.setProperty(mapa[n], k[n]); });
    if (C.tipografia) {
      if (C.tipografia.titulos) r.setProperty("--font-display", C.tipografia.titulos);
      if (C.tipografia.texto) r.setProperty("--font-text", C.tipografia.texto);
      if (C.tipografia.googleFonts && !document.querySelector('link[data-fuentes]')) {
        const l = document.createElement("link");
        l.rel = "stylesheet"; l.href = C.tipografia.googleFonts; l.setAttribute("data-fuentes", "");
        document.head.appendChild(l);
      }
    }
    const m = document.querySelector('meta[name="theme-color"]');
    if (m && k.fondo) m.setAttribute("content", k.fondo);
  })();

  /* ---------- Idioma ---------- */
  HD.idioma = (function () {
    try { const g = localStorage.getItem("hotel:idioma"); if (g === "es" || g === "en") return g; } catch (e) {}
    return C.idiomaInicial === "en" ? "en" : "es";
  })();
  HD.tx = (v) => (v == null ? "" : typeof v === "string" || typeof v === "number" ? String(v) : v[HD.idioma] || v.es || "");
  HD.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Fechas (siempre "AAAA-MM-DD", hora local) ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  HD.aTexto = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  HD.aFecha = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
  HD.hoy = () => HD.aTexto(new Date());
  HD.sumarDias = (s, n) => { const d = HD.aFecha(s); d.setDate(d.getDate() + n); return HD.aTexto(d); };
  HD.noches = (a, b) => Math.round((HD.aFecha(b) - HD.aFecha(a)) / 86400000);
  HD.esFecha = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(HD.aFecha(s));
  HD.locale = () => (HD.idioma === "en" ? "en-US" : "es-SV");
  HD.fmtFecha = (s, op) => (s ? HD.aFecha(s).toLocaleDateString(HD.locale(), op || { day: "numeric", month: "short", year: "numeric" }) : "");
  HD.fmtCorta = (s) => HD.fmtFecha(s, { weekday: "short", day: "numeric", month: "short" });
  HD.fmtHora = (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    if (HD.idioma === "en") return (h % 12 || 12) + (m ? ":" + pad(m) : "") + (h === 12 && !m ? " noon" : h < 12 ? " a.m." : " p.m.");
    if (h === 12 && !m) return "12 m.";
    return (h % 12 || 12) + (m ? ":" + pad(m) : "") + (h < 12 ? " a. m." : " p. m.");
  };
  HD.seCruzan = (a1, s1, a2, s2) => a1 < s2 && a2 < s1; // la salida de una puede ser la llegada de otra

  /* ---------- Dinero ---------- */
  const fmtDinero = {};
  HD.dinero = (n, sinCentavos) => {
    const k = HD.idioma + (sinCentavos ? "0" : "2");
    if (!fmtDinero[k]) {
      fmtDinero[k] = new Intl.NumberFormat(HD.idioma === "en" ? "en-US" : C.idiomaMoneda || "es-SV", {
        style: "currency", currency: C.moneda || "USD", minimumFractionDigits: sinCentavos ? 0 : 2, maximumFractionDigits: sinCentavos ? 0 : 2
      });
    }
    return fmtDinero[k].format(Number(n) || 0);
  };
  HD.redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;

  /* ---------- Estados de reserva ---------- */
  HD.ESTADOS = {
    pendiente_pago: { es: "Pendiente de pago", en: "Awaiting payment", bloquea: true },
    pendiente_verificar: { es: "Pendiente de verificar", en: "Payment being checked", bloquea: true },
    confirmada: { es: "Confirmada", en: "Confirmed", bloquea: true },
    checkin: { es: "Check-in", en: "Checked in", bloquea: true },
    checkout: { es: "Check-out", en: "Checked out", bloquea: true },
    cancelada: { es: "Cancelada", en: "Cancelled", bloquea: false },
    no_show: { es: "No se presentó", en: "No-show", bloquea: false }
  };
  HD.METODOS = {
    tarjeta: { es: "Tarjeta", en: "Card" },
    transferencia: { es: "Transferencia", en: "Bank transfer" },
    hotel: { es: "Pago en el hotel", en: "Pay at the hotel" },
    efectivo: { es: "Efectivo", en: "Cash" }
  };
  HD.bloquea = (r) => !!(HD.ESTADOS[r.estado] && HD.ESTADOS[r.estado].bloquea);

  /* ---------- Tarifas (config.js + cambios guardados desde el panel) ---------- */
  let AJUSTES = { precios: {}, temporadas: null };
  HD.cargarAjustes = async () => {
    const a = await Datos.obtener("ajustes", "tarifas");
    AJUSTES = a || { precios: {}, temporadas: null };
    return AJUSTES;
  };
  HD.temporadas = () => (Array.isArray(AJUSTES.temporadas) ? AJUSTES.temporadas : C.temporadas || []);
  HD.tipos = () => C.habitaciones.map((h) => Object.assign({}, h, { precio: AJUSTES.precios && AJUSTES.precios[h.id] != null ? Number(AJUSTES.precios[h.id]) : h.precio }));
  HD.tipo = (id) => HD.tipos().find((t) => t.id === id) || null;
  HD.unidades = () => C.habitaciones.flatMap((h) => h.unidades.map((u) => ({ id: u, tipoId: h.id })));
  HD.tipoDeUnidad = (u) => { const h = C.habitaciones.find((x) => x.unidades.includes(u)); return h ? HD.tipo(h.id) : null; };
    // Las tarifas de temporada se redondean al dólar entero (config.redondearTarifas = false para dejar centavos).
  const tarifaAjustada = (precio, ajuste) => { const v = precio * (1 + (Number(ajuste) || 0) / 100); return C.redondearTarifas === false ? HD.redondear(v) : Math.round(v); };
  HD.precioDesde = (t) => Math.min(t.precio, ...HD.temporadas().map((s) => tarifaAjustada(t.precio, s.ajuste)));

  function enRango(mmdd, desde, hasta) {
    return desde <= hasta ? mmdd >= desde && mmdd <= hasta : mmdd >= desde || mmdd <= hasta; // rango que cruza el año
  }
  HD.temporadaDe = (fecha) => { const md = fecha.slice(5); return HD.temporadas().find((s) => enRango(md, s.desde, s.hasta)) || null; };
  HD.tarifaNoche = (tipoId, fecha) => {
    const t = HD.tipo(tipoId); if (!t) return { precio: 0, temporada: null };
    const s = HD.temporadaDe(fecha);
    return { precio: tarifaAjustada(t.precio, s ? s.ajuste : 0), temporada: s };
  };

  /* Cotización completa. extras = { desayuno: true, traslado: 2, decoracion: true } */
  HD.cotizar = ({ tipoId, llegada, salida, adultos = 1, ninos = 0, extras = {} }) => {
    const res = { noches: 0, lineas: [], alojamiento: 0, extras: [], totalExtras: 0, total: 0, anticipo: 0, saldo: 0 };
    if (!tipoId || !HD.esFecha(llegada) || !HD.esFecha(salida)) return res;
    const n = HD.noches(llegada, salida);
    if (n <= 0) return res;
    res.noches = n;
    for (let i = 0; i < n; i++) {
      const f = HD.sumarDias(llegada, i), { precio, temporada } = HD.tarifaNoche(tipoId, f);
      const ult = res.lineas[res.lineas.length - 1];
      if (ult && ult.precio === precio && ult.temporadaId === (temporada && temporada.id)) ult.noches++;
      else res.lineas.push({ precio, noches: 1, temporadaId: temporada && temporada.id, temporada: temporada && temporada.nombre });
      res.alojamiento += precio;
    }
    const personas = Number(adultos) + Number(ninos);
    (C.extras || []).forEach((x) => {
      const v = extras[x.id];
      if (!v) return;
      let cantidad = 1, importe = 0;
      if (x.modo === "persona_noche") { cantidad = personas * n; importe = x.precio * cantidad; }
      else if (x.modo === "trayecto") { cantidad = Math.max(0, Math.min(2, Number(v) || 0)); importe = x.precio * cantidad; }
      else importe = x.precio;
      if (cantidad > 0) res.extras.push({ id: x.id, nombre: x.nombre, cantidad, modo: x.modo, importe: HD.redondear(importe) });
    });
    res.alojamiento = HD.redondear(res.alojamiento);
    res.totalExtras = HD.redondear(res.extras.reduce((s, e) => s + e.importe, 0));
    res.total = HD.redondear(res.alojamiento + res.totalExtras);
    res.anticipo = HD.redondear((res.total * (C.porcentajeAnticipo || 0)) / 100);
    res.saldo = HD.redondear(res.total - res.anticipo);
    return res;
  };

  /* ---------- Disponibilidad ---------- */
  HD.unidadLibre = (unidad, llegada, salida, reservas, bloqueos, excluirId) =>
    !reservas.some((r) => r.id !== excluirId && r.unidad === unidad && HD.bloquea(r) && HD.seCruzan(llegada, salida, r.llegada, r.salida)) &&
    !bloqueos.some((b) => b.unidad === unidad && HD.seCruzan(llegada, salida, b.desde, HD.sumarDias(b.hasta, 1)));

  HD.unidadesLibres = (tipoId, llegada, salida, reservas, bloqueos, excluirId) => {
    const t = C.habitaciones.find((h) => h.id === tipoId);
    return t ? t.unidades.filter((u) => HD.unidadLibre(u, llegada, salida, reservas, bloqueos, excluirId)) : [];
  };
  HD.conflicto = (r, reservas, bloqueos) => {
    const otra = reservas.find((o) => o.id !== r.id && o.unidad === r.unidad && HD.bloquea(o) && HD.seCruzan(r.llegada, r.salida, o.llegada, o.salida));
    if (otra) return { tipo: "reserva", con: otra };
    const b = bloqueos.find((x) => x.unidad === r.unidad && HD.seCruzan(r.llegada, r.salida, x.desde, HD.sumarDias(x.hasta, 1)));
    return b ? { tipo: "bloqueo", con: b } : null;
  };
  /* Busca fechas cercanas con el mismo número de noches cuando no hay cupo. */
  HD.fechasCercanas = (tipoId, llegada, noches, reservas, bloqueos, cuantas = 3) => {
    const out = [], hoy = HD.hoy();
    for (let d = 1; d <= 30 && out.length < cuantas; d++) {
      for (const signo of [1, -1]) {
        const a = HD.sumarDias(llegada, d * signo);
        if (a < hoy || out.length >= cuantas) continue;
        const s = HD.sumarDias(a, noches);
        if (HD.unidadesLibres(tipoId, a, s, reservas, bloqueos).length) out.push({ llegada: a, salida: s });
      }
    }
    return out.sort((x, y) => (x.llegada < y.llegada ? -1 : 1));
  };

  /* ---------- Pagos de una reserva ---------- */
  HD.pagado = (r) => HD.redondear((r.pagos || []).reduce((s, p) => s + Number(p.monto || 0), 0));
  HD.saldo = (r) => HD.redondear(Number(r.total || 0) - HD.pagado(r));

  /* ---------- Código de reserva ---------- */
  HD.nuevoCodigo = (existentes) => {
    const L = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I/L para dictarlo por teléfono
    let c;
    do {
      c = (C.prefijoCodigo || "HD") + "-";
      for (let i = 0; i < 5; i++) c += L[Math.floor(Math.random() * L.length)];
    } while (existentes && existentes.some((r) => r.codigo === c));
    return c;
  };

  /* ---------- Calendario .ics ---------- */
  HD.ics = (r) => {
    const t = HD.tipo(r.tipoId), f = (s) => s.replace(/-/g, "");
    const [hi, mi] = C.politicas.checkIn.split(":"), [ho, mo] = C.politicas.checkOut.split(":");
    const escapar = (s) => String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
    const lineas = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//" + C.nombre + "//Reservas//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + r.codigo + "@" + (C.prefijoCodigo || "hd").toLowerCase() + ".reservas",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""),
      "DTSTART:" + f(r.llegada) + "T" + hi + mi + "00",
      "DTEND:" + f(r.salida) + "T" + ho + mo + "00",
      "SUMMARY:" + escapar(C.nombre + " · " + HD.tx(t && t.nombre) + " · " + r.codigo),
      "LOCATION:" + escapar(HD.tx(C.contacto.direccion)),
      "DESCRIPTION:" + escapar((HD.idioma === "en" ? "Booking " : "Reserva ") + r.codigo + "\nCheck-in " + HD.fmtHora(C.politicas.checkIn) + " · Check-out " + HD.fmtHora(C.politicas.checkOut)),
      "END:VEVENT", "END:VCALENDAR"
    ];
    return lineas.join("\r\n");
  };

  /* ---------- Mensaje para WhatsApp ---------- */
  HD.linkWhatsApp = (texto) => "https://wa.me/" + String(C.contacto.whatsapp).replace(/\D/g, "") + (texto ? "?text=" + encodeURIComponent(texto) : "");
  HD.mensajeReserva = (r) => {
    const t = HD.tipo(r.tipoId), en = HD.idioma === "en";
    const L = [
      en ? "Hello, this is my booking at " + C.nombre + ":" : "Hola, esta es mi reserva en " + C.nombre + ":",
      (en ? "Code: " : "Código: ") + r.codigo,
      (en ? "Name: " : "Nombre: ") + r.cliente.nombre,
      (en ? "Room: " : "Habitación: ") + HD.tx(t && t.nombre),
      (en ? "Arrival: " : "Llegada: ") + HD.fmtFecha(r.llegada) + " (" + HD.fmtHora(C.politicas.checkIn) + ")",
      (en ? "Departure: " : "Salida: ") + HD.fmtFecha(r.salida) + " (" + HD.fmtHora(C.politicas.checkOut) + ")",
      (en ? "Guests: " : "Huéspedes: ") + r.adultos + (en ? " adults" : " adultos") + (r.ninos ? ", " + r.ninos + (en ? " children" : " niños") : ""),
      (en ? "Total: " : "Total: ") + HD.dinero(r.total),
      (en ? "Paid: " : "Pagado: ") + HD.dinero(HD.pagado(r)) + " · " + (en ? "Balance: " : "Saldo: ") + HD.dinero(HD.saldo(r)),
      (en ? "Payment: " : "Pago: ") + HD.tx(HD.METODOS[r.metodo]) + " · " + HD.tx(HD.ESTADOS[r.estado])
    ];
    if (r.nota) L.push((en ? "Note: " : "Nota: ") + r.nota);
    return L.join("\n");
  };

  /* ---------- Archivos ---------- */
  HD.descargar = (nombre, contenido, tipo) => {
    const blob = new Blob([contenido], { type: tipo || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  HD.csv = (filas) => "﻿" + filas.map((f) => f.map((v) => {
    const s = v == null ? "" : String(v);
    return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(",")).join("\r\n");

  // Ruta base: "" en el sitio, "../" en el panel (admin/ define window.HD_RAIZ antes de cargar este archivo).
  HD.raiz = window.HD_RAIZ || "";
  HD.ruta = (r) => (!r || /^(https?:|data:|\/)/.test(r) ? r : HD.raiz + r);
  HD.foto = (nombre, ancho) => HD.raiz + "assets/img/" + nombre + "-" + (ancho || 800) + ".webp";

  /* ---------- Datos de ejemplo de la demo ---------- */
  function azar(semilla) { // generador repetible (mulberry32)
    let a = semilla >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const NOMBRES = ["Lucía", "Mario", "Sofía", "Andrés", "Valeria", "Diego", "Camila", "Jorge", "Paula", "Ricardo", "Elena", "Tomás", "Gabriela", "Óscar", "Natalia", "Fernando", "Daniela", "Emma", "Liam", "Olivia", "Noah", "Marta", "Raúl", "Isabel", "Hugo"];
  const APELLIDOS = ["Ejemplo", "Demo", "Prueba", "Muestra", "Ficticio", "Ensayo"];
  const NOTAS = ["Llegamos tarde, cerca de las 9 p. m.", "Es nuestro aniversario.", "Necesitamos una cuna, por favor.", "Alergia a los mariscos.", "", "", "", "", ""];

  function comprobanteEjemplo(codigo, monto) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" viewBox="0 0 480 640"><rect width="480" height="640" fill="#fbfaf7"/><rect x="24" y="24" width="432" height="592" fill="none" stroke="#c9c4b8"/><text x="48" y="90" font-family="Arial" font-size="22" fill="#1d2530">Comprobante de transferencia</text><text x="48" y="120" font-family="Arial" font-size="14" fill="#5a6270">IMAGEN DE EJEMPLO · DEMO</text><text x="48" y="200" font-family="Arial" font-size="16" fill="#1d2530">Concepto: ' + codigo + '</text><text x="48" y="240" font-family="Arial" font-size="16" fill="#1d2530">Monto: $' + monto.toFixed(2) + '</text><text x="48" y="280" font-family="Arial" font-size="16" fill="#1d2530">Cuenta destino: 000-000000-0</text><rect x="48" y="330" width="384" height="2" fill="#c9c4b8"/><text x="48" y="380" font-family="Arial" font-size="14" fill="#5a6270">Operación aprobada</text></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function generar(semilla) {
    const rnd = azar(semilla), entre = (a, b) => a + Math.floor(rnd() * (b - a + 1)), uno = (arr) => arr[Math.floor(rnd() * arr.length)];
    const hoy = HD.hoy(), reservas = [], clientes = [];
    const bloqueos = [{ id: "bloqueo-demo-1", unidad: "202", desde: HD.sumarDias(hoy, 9), hasta: HD.sumarDias(hoy, 11), motivo: "Mantenimiento del aire acondicionado" }];
    // Clientes: algunos repiten estadía para que el historial tenga sentido.
    for (let i = 0; i < 26; i++) {
      const n = NOMBRES[i % NOMBRES.length], a = APELLIDOS[(i * 7) % APELLIDOS.length];
      const correo = (n + "." + a).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") + "@correo.example";
      clientes.push({ id: "cliente-" + (i + 1), nombre: n + " " + a, telefono: "+503 0000 " + String(1000 + i * 37).slice(-4), correo, notas: i === 2 ? "Prefiere planta baja." : i === 7 ? "Cliente frecuente: ofrecer bienvenida." : "", creado: HD.sumarDias(hoy, -200) + "T10:00:00.000Z" });
    }
    const unidades = HD.unidades();
    unidades.forEach((u, iu) => {
      let cursor = -185 + entre(0, 6);
      for (;;) {
        const futuro = cursor >= 0;
        const llegada = HD.sumarDias(hoy, cursor + (futuro ? entre(3, 12) : entre(1, 7)));
        const noches = uno([1, 2, 2, 2, 3, 3, 4, 5]);
        const salida = HD.sumarDias(llegada, noches);
        cursor = HD.noches(hoy, salida);
        if (HD.noches(hoy, llegada) > 27) break;
        if (bloqueos.some((b) => b.unidad === u.id && HD.seCruzan(llegada, salida, b.desde, HD.sumarDias(b.hasta, 1)))) continue;
        const t = C.habitaciones.find((h) => h.id === u.tipoId);
        const adultos = entre(1, Math.min(2, t.capacidad.adultos)) + (t.capacidad.adultos > 2 && rnd() < 0.5 ? 1 : 0);
        const ninos = t.capacidad.ninos && adultos < t.capacidad.max && rnd() < 0.35 ? entre(1, Math.min(t.capacidad.ninos, t.capacidad.max - adultos)) : 0;
        const extras = { desayuno: rnd() < 0.55, traslado: rnd() < 0.2 ? uno([1, 2]) : 0, decoracion: rnd() < 0.1 };
        const q = HD.cotizar({ tipoId: u.tipoId, llegada, salida, adultos, ninos, extras });
        const cli = clientes[entre(0, clientes.length - 1)];
        const metodo = uno(["tarjeta", "tarjeta", "tarjeta", "transferencia", "transferencia", "hotel", "efectivo"]);
        const origen = metodo === "efectivo" ? uno(["whatsapp", "recepcion"]) : uno(["web", "web", "web", "whatsapp"]);
        let creadoDia = HD.sumarDias(llegada, -entre(2, 35));
        if (creadoDia > hoy) creadoDia = hoy;
        const dl = HD.noches(hoy, llegada), ds = HD.noches(hoy, salida);
        let estado;
        if (ds < 0) estado = rnd() < 0.05 ? "no_show" : rnd() < 0.06 ? "cancelada" : "checkout";
        else if (dl === 0) estado = metodo === "hotel" ? "pendiente_pago" : "confirmada";
        else if (dl < 0) estado = "checkin";
        else {
          const x = rnd();
          estado = x < 0.1 ? "cancelada" : metodo === "transferencia" && x < 0.45 ? "pendiente_verificar" : metodo === "hotel" ? "pendiente_pago" : "confirmada";
        }
        if (estado === "checkout" && ds === 0) estado = "checkin";
        const pagos = [];
        const pago = (monto, m, fecha, nota) => pagos.push({ id: "p-" + reservas.length + "-" + pagos.length, monto: HD.redondear(monto), metodo: m, fecha, nota: nota || "" });
        if (["confirmada", "checkin", "checkout"].includes(estado) && metodo !== "hotel" && metodo !== "efectivo") pago(q.anticipo, metodo, creadoDia, metodo === "tarjeta" ? "Anticipo en línea" : "Anticipo verificado");
        if (["confirmada", "checkin", "checkout"].includes(estado) && metodo === "efectivo" && rnd() < 0.5) pago(q.anticipo, "transferencia", creadoDia, "Anticipo por WhatsApp");
        if (estado === "checkin" && (metodo === "hotel" || metodo === "efectivo")) pago(q.total - HD.redondear(pagos.reduce((s, p) => s + p.monto, 0)), uno(["efectivo", "tarjeta"]), llegada, "Pago al llegar");
        if (estado === "checkout") { const resto = q.total - pagos.reduce((s, p) => s + p.monto, 0); if (resto > 0) pago(resto, uno(["efectivo", "tarjeta"]), salida, "Saldo en recepción"); }
        if (estado === "cancelada" && metodo === "tarjeta" && rnd() < 0.5) pago(q.anticipo, "tarjeta", creadoDia, "Anticipo no reembolsable");
        reservas.push({
          id: "reserva-demo-" + (reservas.length + 1), codigo: "", tipoId: u.tipoId, unidad: u.id, llegada, salida, adultos, ninos, extras,
          total: q.total, anticipo: q.anticipo, estado, metodo, origen, clienteId: cli.id,
          cliente: { nombre: cli.nombre, telefono: cli.telefono, correo: cli.correo }, nota: uno(NOTAS),
          comprobante: estado === "pendiente_verificar" ? comprobanteEjemplo("", q.anticipo) : null,
          pagos, historial: [{ fecha: creadoDia + "T09:00:00.000Z", texto: "Reserva creada (" + origen + ")" }], creado: creadoDia + "T09:00:00.000Z"
        });
      }
    });
    reservas.forEach((r) => { r.codigo = HD.nuevoCodigo(reservas); if (r.comprobante) r.comprobante = comprobanteEjemplo(r.codigo, r.anticipo); });
    return { reservas, clientes: clientes.filter((c) => reservas.some((r) => r.clienteId === c.id)), bloqueos };
  }

  HD.sembrar = async () => {
    const hoy = HD.hoy(), lim = HD.sumarDias(hoy, 28);
    let datos = null;
    // Busca una semilla con 15 a 25 reservas en las próximas 4 semanas, llegadas y salidas hoy.
    for (let s = 1; s < 400; s++) {
      const d = generar(s * 7919 + hoy.replace(/-/g, "") * 1);
      const prox = d.reservas.filter((r) => r.llegada >= hoy && r.llegada < lim).length;
      const llegan = d.reservas.filter((r) => r.llegada === hoy).length, salen = d.reservas.filter((r) => r.salida === hoy).length;
      if (prox >= 17 && prox <= 23 && llegan >= 2 && salen >= 1) { datos = d; break; }
      if (!datos) datos = d;
    }
    for (const r of datos.reservas) await Datos.crear("reservas", r);
    for (const c of datos.clientes) await Datos.crear("clientes", c);
    for (const b of datos.bloqueos) await Datos.crear("bloqueos", b);
    await Datos.marcarSembrado();
  };

  HD.asegurarDatos = async () => {
    if (Datos.proveedor === "local" && C.datos.modoDemo && (await Datos.vacia())) await HD.sembrar();
    await HD.cargarAjustes();
  };
  HD.reiniciarDemo = async () => { await Datos.reiniciar(); await HD.asegurarDatos(); };

  /* ---------- Clientes: crea o actualiza por correo o teléfono ---------- */
  HD.guardarCliente = async (datos) => {
    const lista = await Datos.listar("clientes");
    const norm = (s) => String(s || "").toLowerCase().replace(/\s/g, "");
    const tel = (s) => String(s || "").replace(/\D/g, "");
    const existe = lista.find((c) => (datos.correo && norm(c.correo) === norm(datos.correo)) || (tel(datos.telefono).length >= 8 && tel(c.telefono) === tel(datos.telefono)));
    if (existe) return Datos.actualizar("clientes", existe.id, { nombre: datos.nombre || existe.nombre, telefono: datos.telefono || existe.telefono, correo: datos.correo || existe.correo });
    return Datos.crear("clientes", { nombre: datos.nombre, telefono: datos.telefono, correo: datos.correo, notas: "" });
  };

  /* ---------- Validaciones de formulario compartidas ---------- */
  HD.correoValido = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || "").trim());
  HD.telefonoValido = (s) => String(s || "").replace(/\D/g, "").length >= 8;
})();
