/* Panel de administración. Usa solo HD (core.js) y Datos (storage.js). */
(function () {
  const C = HD.cfg, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = HD.esc, tx = HD.tx;
  HD.idioma = "es"; // el panel está en español

  /* ---------- Iconos ---------- */
  const svg = (d, vb) => '<svg viewBox="' + (vb || "0 0 24 24") + '" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
  const I = {
    inicio: svg('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>'),
    calendario: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    reservas: svg('<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-3-2-3 2-3-2-3 2V4.5a1 1 0 0 1 1-1Z"/><path d="M9 8.5h6M9 12.5h6"/>'),
    clientes: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.6 3.1-6 6.5-6s6 2.4 6.5 6M16 4.8a3.3 3.3 0 0 1 0 6.4M18 14.5c2 .7 3.3 2.7 3.5 5.5"/>'),
    habitaciones: svg('<path d="M3 19V7m0 8h18v4m0-4v-3a2.5 2.5 0 0 0-2.5-2.5H11V15M7 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/>'),
    reportes: svg('<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/>'),
    mas: svg('<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>'),
    cerrar: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    buscar: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    izq: svg('<path d="M14.5 6 8.5 12l6 6"/>'),
    der: svg('<path d="M9.5 6l6 6-6 6"/>'),
    sitio: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
    reiniciar: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5"/>'),
    salir: svg('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l4-4-4-4M14 12H4"/>'),
    llave: svg('<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2 2"/>'),
    basura: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.9a8.1 8.1 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.2Z"/></svg>'
  };
  const VISTAS = [
    { id: "inicio", nombre: "Inicio" }, { id: "calendario", nombre: "Calendario" }, { id: "reservas", nombre: "Reservas" },
    { id: "clientes", nombre: "Clientes" }, { id: "habitaciones", nombre: "Habitaciones y precios", corto: "Habitaciones" }, { id: "reportes", nombre: "Reportes" }
  ];

  /* ---------- Estado ---------- */
  let RES = [], CLI = [], BLO = [];
  let vista = "inicio";
  const filtros = { q: "", desde: "", hasta: "", estado: "", tipo: "", metodo: "", limite: 25, orden: "llegada-desc" };
  const cal = { inicio: HD.sumarDias(HD.hoy(), -2), dias: 14, canceladas: false };
  let periodoReportes = 6;

  async function cargar() {
    [RES, CLI, BLO] = await Promise.all([Datos.listar("reservas"), Datos.listar("clientes"), Datos.listar("bloqueos")]);
    await HD.cargarAjustes();
  }
  const reserva = (id) => RES.find((r) => r.id === id);
  const nombreTipo = (id) => { const t = HD.tipo(id); return t ? tx(t.nombre) : "—"; };
  const estadoBadge = (e) => '<span class="badge st-' + e + '">' + esc(tx(HD.ESTADOS[e])) + "</span>";
  const fechaCorta = (s) => HD.fmtFecha(s, { day: "numeric", month: "short" });
  const fechaHora = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("es-SV", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("es-SV", { hour: "2-digit", minute: "2-digit" }); };
  const nochesTxt = (n) => n + (n === 1 ? " noche" : " noches");

  /* ---------- Avisos ---------- */
  function aviso(texto, malo) {
    const el = document.createElement("div");
    el.className = "toast" + (malo ? " toast--bad" : ""); el.textContent = texto;
    $("[data-toasts]").appendChild(el);
    setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 200); }, 3400);
  }

  /* ---------- Marca ---------- */
  function pintarMarca() {
    $$("[data-nombre]").forEach((e) => (e.textContent = C.nombre));
    $$("[data-logo]").forEach((img) => {
      if (C.logo) img.src = HD.ruta(C.logo);
      else img.outerHTML = '<span class="brand__mark" aria-hidden="true">' + esc(C.nombre.trim().charAt(0).toUpperCase()) + "</span>";
    });
    $$("[data-demo]").forEach((e) => (e.hidden = !C.datos.modoDemo));
    document.title = "Panel de reservas · " + C.nombre;
    if (!C.datos.modoDemo) document.documentElement.style.setProperty("--banner-real", "0px");
  }

  /* ============================================================
     INICIO DE SESIÓN (demo)
     En producción: Supabase Auth (correo y contraseña por empleado).
     ============================================================ */
  const sesionActiva = () => Datos.conSesion();
  function mostrarLogin() {
    $("#login").hidden = false; $("#app").hidden = true;
    setTimeout(() => $("#l-usuario").focus(), 50);
  }
  $("[data-autollenar]").addEventListener("click", () => { $("#l-usuario").value = C.adminDemo.usuario; $("#l-clave").value = C.adminDemo.contrasena; $("#form-login button[type=submit]").focus(); });
  $("#form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const u = $("#l-usuario").value.trim(), c = $("#l-clave").value;
    let ok = false;
    try { ok = await Datos.iniciarSesion(u, c); } catch (err) { ok = false; }
    if (!ok) {
      $("#e-login").textContent = C.datos.modoDemo ? "Usuario o contraseña incorrectos. En la demo son demo y demo." : "Correo o contraseña incorrectos.";
      $("#l-usuario").setAttribute("aria-invalid", "true"); $("#l-clave").setAttribute("aria-invalid", "true");
      return;
    }
    await entrar();
  });
  ["#l-usuario", "#l-clave"].forEach((s) => $(s).addEventListener("input", () => { $("#e-login").textContent = ""; $$("#form-login [aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid")); }));
  $$("[data-salir]").forEach((b) => b.addEventListener("click", salir));
  function salir() { Datos.cerrarSesion(); location.hash = ""; mostrarLogin(); }

  async function entrar() {
    $("#login").hidden = true; $("#app").hidden = false;
    await cargar();
    pintarNav();
    irDesdeHash();
  }

  /* ---------- Navegación ---------- */
  function pendientes() { return RES.filter((r) => r.estado === "pendiente_pago" || r.estado === "pendiente_verificar").length; }
  function pintarNav() {
    const p = pendientes();
    $("[data-nav]").innerHTML = VISTAS.map((v) => '<a class="nav-item" href="#/' + v.id + '"' + (v.id === vista ? ' aria-current="page"' : "") + ">" + I[v.id] + "<span>" + esc(v.nombre) + "</span>" + (v.id === "reservas" && p ? '<span class="count" aria-label="' + p + ' pendientes">' + p + "</span>" : "") + "</a>").join("");
    const tabs = ["inicio", "calendario", "reservas", "clientes"];
    $("[data-tabbar]").innerHTML = tabs.map((id) => { const v = VISTAS.find((x) => x.id === id); return '<a class="tab" href="#/' + id + '"' + (id === vista ? ' aria-current="page"' : "") + ">" + I[id] + "<span>" + esc(v.corto || v.nombre) + "</span>" + (id === "reservas" && p ? '<span class="dot">' + p + "</span>" : "") + "</a>"; }).join("") +
      '<button class="tab" type="button" data-abrir-mas' + (["habitaciones", "reportes"].includes(vista) ? ' aria-current="page"' : "") + ">" + I.mas + "<span>Más</span></button>";
    const v = VISTAS.find((x) => x.id === vista);
    $("[data-titulo-movil]").textContent = v ? v.corto || v.nombre : "";
  }
  function irDesdeHash() {
    const id = (location.hash.match(/^#\/(\w+)/) || [])[1];
    vista = VISTAS.some((v) => v.id === id) ? id : "inicio";
    pintarNav(); pintarVista(true);
  }
  window.addEventListener("hashchange", () => { if (sesionActiva()) { cerrarSheet(); irDesdeHash(); $("#vista").focus({ preventScroll: true }); window.scrollTo(0, 0); } });

  const dlgMas = $("#dlg-mas");
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-abrir-mas]")) {
      $("[data-mas]").innerHTML =
        '<a href="#/habitaciones">' + I.habitaciones + "Habitaciones y precios</a>" +
        '<a href="#/reportes">' + I.reportes + "Reportes</a>" +
        '<a href="../" target="_blank" rel="noopener">' + I.sitio + "Ver sitio público</a>" +
        (C.datos.modoDemo ? '<button type="button" data-reiniciar>' + I.reiniciar + "Reiniciar demo</button>" : "") +
        '<button type="button" data-salir-m>' + I.salir + "Cerrar sesión</button>";
      dlgMas.showModal();
    }
    if (e.target.closest("[data-salir-m]")) { cerrarSheet(); salir(); }
    if (e.target === dlgMas) cerrarSheet();
    if (e.target.closest("[data-nueva]")) { cerrarSheet(); formReserva({}); }
    if (e.target.closest("[data-reiniciar]")) reiniciar();
    const abre = e.target.closest("[data-reserva]"); if (abre) { e.preventDefault(); abrirReserva(abre.dataset.reserva, abre); }
    const cli = e.target.closest("[data-cliente]"); if (cli) { e.preventDefault(); abrirCliente(cli.dataset.cliente, cli); }
  });
  function cerrarSheet() {
    if (!dlgMas.open) return;
    dlgMas.classList.add("is-closing");
    setTimeout(() => { dlgMas.classList.remove("is-closing"); dlgMas.close(); }, 170);
  }
  async function reiniciar() {
    if (!confirm("Se borran todas las reservas de prueba y se crean otras nuevas. ¿Continuar?")) return;
    cerrarSheet();
    await HD.reiniciarDemo(); await cargar();
    cal.inicio = HD.sumarDias(HD.hoy(), -2);
    pintarNav(); pintarVista(true);
    aviso("Demo reiniciada con datos nuevos.");
  }

  function pintarVista(animar) {
    const main = $("#vista");
    main.innerHTML = { inicio: vInicio, calendario: vCalendario, reservas: vReservas, clientes: vClientes, habitaciones: vHabitaciones, reportes: vReportes }[vista]();
    if (animar) { main.classList.remove("view-enter"); void main.offsetWidth; main.classList.add("view-enter"); }
    ({ calendario: enlazarCalendario, reservas: enlazarReservas, clientes: enlazarClientes, habitaciones: enlazarHabitaciones, reportes: enlazarReportes }[vista] || (() => {}))();
  }

  /* ============================================================
     ESTADÍSTICAS
     ============================================================ */
  const totalUnidades = () => HD.unidades().length;
  const ocupadasEn = (f) => RES.filter((r) => HD.bloquea(r) && r.llegada <= f && f < r.salida).length;
  function ocupacionMes(a, m) {
    const dias = new Date(a, m + 1, 0).getDate(); let noches = 0;
    for (let d = 1; d <= dias; d++) noches += ocupadasEn(a + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"));
    return { noches, pct: noches / (totalUnidades() * dias) };
  }
  const pagosDe = (filtro) => RES.flatMap((r) => (r.pagos || []).map((p) => Object.assign({ reserva: r }, p))).filter(filtro);
  const claveMes = (a, m) => a + "-" + String(m + 1).padStart(2, "0");
  const ingresosMes = (a, m) => HD.redondear(pagosDe((p) => String(p.fecha).startsWith(claveMes(a, m))).reduce((s, p) => s + Number(p.monto), 0));
  const pct = (x) => Math.round(x * 100) + " %";

  /* ============================================================
     VISTA: INICIO
     ============================================================ */
  function filaReserva(r, accion) {
    return '<li><button class="row" type="button" data-reserva="' + r.id + '"><span class="row__name" title="' + esc(r.cliente.nombre) + '">' + esc(r.cliente.nombre) + '</span><span class="row__side">' + (accion || estadoBadge(r.estado)) + '<span class="row__amount">' + (HD.saldo(r) > 0 ? "Saldo " + HD.dinero(HD.saldo(r)) : "Pagado") + '</span></span><span class="row__meta">' + esc(r.unidad + " · " + nombreTipo(r.tipoId) + " · " + nochesTxt(HD.noches(r.llegada, r.salida))) + "</span></button></li>";
  }
  function vInicio() {
    const hoy = HD.hoy(), d = new Date(), a = d.getFullYear(), m = d.getMonth();
    const llegan = RES.filter((r) => r.llegada === hoy && HD.bloquea(r) && r.estado !== "checkout");
    const salen = RES.filter((r) => r.salida === hoy && HD.bloquea(r));
    const pend = RES.filter((r) => r.estado === "pendiente_pago" || r.estado === "pendiente_verificar").sort((x, y) => (x.llegada < y.llegada ? -1 : 1));
    const occHoy = ocupadasEn(hoy), om = ocupacionMes(a, m), ing = ingresosMes(a, m), total = totalUnidades();
    const porCobrar = HD.redondear(RES.filter((r) => ["confirmada", "checkin", "pendiente_pago", "pendiente_verificar"].includes(r.estado)).reduce((s, r) => s + Math.max(0, HD.saldo(r)), 0));
    const semana = Array.from({ length: 14 }, (_, i) => { const f = HD.sumarDias(hoy, i); return { f, n: ocupadasEn(f) }; });
    const lista = (titulo, arr, vacio, accion) => '<section class="card" aria-labelledby="h-' + titulo.replace(/\W/g, "") + '"><div class="card__head"><h2 id="h-' + titulo.replace(/\W/g, "") + '">' + esc(titulo) + '</h2><span class="count">' + arr.length + "</span></div>" +
      (arr.length ? '<ul class="rows">' + arr.slice(0, 8).map((r) => filaReserva(r, accion && accion(r))).join("") + "</ul>" + (arr.length > 8 ? '<div class="empty"><a class="link" href="#/reservas">Ver las ' + arr.length + "</a></div>" : "") : '<p class="empty">' + esc(vacio) + "</p>") + "</section>";
    return '<div class="view-head"><div><h1>Hoy</h1><p>' + esc(HD.fmtFecha(hoy, { weekday: "long", day: "numeric", month: "long", year: "numeric" })) + "</p></div></div>" +
      '<div class="kpis">' +
      '<div class="card kpi"><span class="kpi__label">Ocupación hoy</span><span class="kpi__value">' + pct(occHoy / total) + '</span><div class="meter"><span style="width:' + Math.round((occHoy / total) * 100) + '%"></span></div><span class="kpi__sub">' + occHoy + " de " + total + " habitaciones</span></div>" +
      '<div class="card kpi"><span class="kpi__label">Ocupación de ' + esc(d.toLocaleDateString("es-SV", { month: "long" })) + '</span><span class="kpi__value">' + pct(om.pct) + '</span><div class="meter"><span style="width:' + Math.round(om.pct * 100) + '%"></span></div><span class="kpi__sub">' + om.noches + " noches vendidas</span></div>" +
      '<div class="card kpi"><span class="kpi__label">Ingresos del mes</span><span class="kpi__value">' + HD.dinero(ing, true) + '</span><span class="kpi__sub">Pagos recibidos · por cobrar ' + HD.dinero(porCobrar, true) + "</span></div>" +
      '<button class="card kpi' + (pend.length ? " kpi--alert" : "") + '" type="button" data-ir-pendientes><span class="kpi__label">Pendientes de pago o verificación</span><span class="kpi__value">' + pend.length + '</span><span class="kpi__sub">' + (function (n) { return n === 1 ? "1 transferencia por verificar" : n + " transferencias por verificar"; })(RES.filter((r) => r.estado === "pendiente_verificar").length) + "</span></button>" +
      "</div>" +
      '<div class="dash-grid">' +
      lista("Llegadas de hoy", llegan, "Nadie llega hoy.", (r) => (r.estado === "checkin" ? estadoBadge("checkin") : '<span class="badge badge--plain st-confirmada">Por hacer check-in</span>')) +
      lista("Salidas de hoy", salen, "Nadie sale hoy.", (r) => (r.estado === "checkout" ? estadoBadge("checkout") : '<span class="badge badge--plain st-checkout">Por hacer check-out</span>')) +
      lista("Pendientes", pend, "No hay pagos ni transferencias pendientes.") +
      "</div>" +
      '<section class="card week" aria-labelledby="h-semana"><div class="card__head"><h2 id="h-semana">Ocupación de los próximos 14 días</h2><a class="link" href="#/calendario">Ver calendario</a></div>' +
      '<div class="week__bars" role="img" aria-label="' + esc(semana.map((s) => fechaCorta(s.f) + ": " + s.n + " de " + total).join("; ")) + '">' + semana.map((s, i) => '<div class="week__bar' + (i === 0 ? " is-today" : "") + (s.n >= total ? " is-full" : "") + '"><small class="num" style="font-size:11px;color:var(--muted)">' + s.n + '</small><span style="height:' + Math.max(2, (s.n / total) * 86) + "px;animation-delay:" + i * 25 + 'ms"></span></div>').join("") + "</div>" +
      '<div class="week__labels" aria-hidden="true">' + semana.map((s, i) => '<span class="' + (i === 0 ? "is-today" : "") + '">' + esc(HD.aFecha(s.f).toLocaleDateString("es-SV", { weekday: "narrow" })) + "<br>" + HD.aFecha(s.f).getDate() + "</span>").join("") + "</div></section>";
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-ir-pendientes]")) { filtros.estado = "pendientes"; location.hash = "#/reservas"; } });

  /* ============================================================
     VISTA: CALENDARIO
     ============================================================ */
  function vCalendario() {
    const fin = HD.sumarDias(cal.inicio, cal.dias - 1), hoy = HD.hoy();
    const dias = Array.from({ length: cal.dias }, (_, i) => HD.sumarDias(cal.inicio, i));
    const finExcl = HD.sumarDias(cal.inicio, cal.dias);
    const visibles = RES.filter((r) => (cal.canceladas || HD.bloquea(r)) && HD.seCruzan(r.llegada, r.salida, cal.inicio, finExcl));
    const head = '<div class="cal__head"><div class="cal__corner">Habitación</div>' + dias.map((f) => { const d = HD.aFecha(f), we = d.getDay() === 0 || d.getDay() === 6; return '<div class="cal__day' + (we ? " is-weekend" : "") + (f === hoy ? " is-today" : "") + '">' + esc(d.toLocaleDateString("es-SV", { weekday: "short" }).replace(".", "")) + "<b>" + d.getDate() + "</b></div>"; }).join("") + "</div>";
    const filas = HD.unidades().map((u) => {
      const t = HD.tipo(u.tipoId);
      const celdas = dias.map((f) => { const d = HD.aFecha(f), we = d.getDay() === 0 || d.getDay() === 6; return '<button class="cal__cell' + (we ? " is-weekend" : "") + (f === hoy ? " is-today" : "") + '" type="button" tabindex="-1" data-celda="' + u.id + "|" + f + '" aria-label="Nueva reserva, habitación ' + u.id + ", " + esc(fechaCorta(f)) + '"></button>'; }).join("");
      const barras = visibles.filter((r) => r.unidad === u.id).map((r) => barra(r.llegada, r.salida, 0.5, "bar-" + r.estado, r.cliente.nombre, 'data-reserva="' + r.id + '" aria-label="' + esc(r.cliente.nombre + ", " + tx(HD.ESTADOS[r.estado]) + ", " + fechaCorta(r.llegada) + " a " + fechaCorta(r.salida)) + '"')).join("") +
        BLO.filter((b) => b.unidad === u.id && HD.seCruzan(b.desde, HD.sumarDias(b.hasta, 1), cal.inicio, finExcl)).map((b) => barra(b.desde, HD.sumarDias(b.hasta, 1), 0, "bar-bloqueo", (b.motivo || "Bloqueada"), 'data-ir-bloqueos aria-label="Bloqueada: ' + esc(b.motivo || "") + '"', I.llave)).join("");
      return '<div class="cal__row"><div class="cal__room"><b>' + esc(u.id) + "</b><span>" + esc(tx(t.nombre)) + "</span></div>" + celdas + barras + "</div>";
    }).join("");
    const leyenda = Object.keys(HD.ESTADOS).filter((k) => cal.canceladas || HD.ESTADOS[k].bloquea).map((k) => '<li><i class="bar-' + k + '"></i>' + esc(tx(HD.ESTADOS[k])) + "</li>").join("") + '<li><i class="hatch"></i>Bloqueada</li>';
    return '<div class="view-head"><div><h1>Calendario de ocupación</h1><p>Toca una reserva para ver el detalle, o un día libre para crear una.</p></div></div>' +
      '<div class="cal-toolbar"><span class="cal-toolbar__range">' + esc(HD.fmtFecha(cal.inicio, { day: "numeric", month: "short" }) + " – " + HD.fmtFecha(fin, { day: "numeric", month: "short", year: "numeric" })) + "</span>" +
      '<div class="seg" role="group" aria-label="Mover fechas"><button type="button" data-cal="-1" aria-label="Anterior">' + I.izq.replace("<svg", '<svg width="18" height="18"') + '</button><button type="button" data-cal="hoy">Hoy</button><button type="button" data-cal="1" aria-label="Siguiente">' + I.der.replace("<svg", '<svg width="18" height="18"') + "</button></div>" +
      '<div class="seg" role="group" aria-label="Días visibles"><button type="button" data-dias="14" aria-pressed="' + (cal.dias === 14) + '">14 días</button><button type="button" data-dias="31" aria-pressed="' + (cal.dias === 31) + '">31 días</button></div>' +
      '<label class="check"><input type="checkbox" data-canceladas' + (cal.canceladas ? " checked" : "") + "> Ver canceladas</label></div>" +
      '<ul class="legend" aria-label="Colores por estado">' + leyenda + "</ul>" +
      '<div class="cal" data-cal-scroll style="--days:' + cal.dias + '"><div class="cal__grid">' + head + filas + "</div></div>";
  }
  function barra(desde, hasta, medio, clase, texto, attrs, icono) {
    let a = HD.noches(cal.inicio, desde) + medio, b = HD.noches(cal.inicio, hasta) + medio, cortes = "";
    if (a < 0) { a = 0; cortes += " cut-l"; }
    if (b > cal.dias) { b = cal.dias; cortes += " cut-r"; }
    if (b <= a) return "";
    return '<button class="cal__bar ' + clase + cortes + '" type="button" title="' + esc(texto) + '" style="left:calc(var(--lw) + var(--cw) * ' + a + " + 2px);width:calc(var(--cw) * " + (b - a) + ' - 4px)" ' + attrs + ">" + (icono ? icono.replace("<svg", '<svg class="ico"') : "") + "<span>" + esc(texto) + "</span></button>";
  }
  function enlazarCalendario() {
    const sc = $("[data-cal-scroll]");
    const ajustar = () => { const w = sc.clientWidth, lw = innerWidth <= 900 ? 84 : 136; sc.style.setProperty("--cw", Math.max(innerWidth <= 900 ? 44 : 40, Math.floor((w - lw - 2) / cal.dias)) + "px"); };
    ajustar();
    const hoyCol = HD.noches(cal.inicio, HD.hoy());
    if (hoyCol > 2 && hoyCol < cal.dias) sc.scrollLeft = (hoyCol - 1) * parseFloat(getComputedStyle(sc).getPropertyValue("--cw"));
    $$("[data-cal]").forEach((b) => b.addEventListener("click", () => {
      const v = b.dataset.cal, paso = cal.dias === 14 ? 7 : 28;
      cal.inicio = v === "hoy" ? HD.sumarDias(HD.hoy(), -2) : HD.sumarDias(cal.inicio, Number(v) * paso);
      pintarVista(false);
    }));
    $$("[data-dias]").forEach((b) => b.addEventListener("click", () => { cal.dias = Number(b.dataset.dias); pintarVista(false); }));
    $("[data-canceladas]").addEventListener("change", (e) => { cal.canceladas = e.target.checked; pintarVista(false); });
    sc.addEventListener("click", (e) => {
      const c = e.target.closest("[data-celda]");
      if (c) { const [unidad, f] = c.dataset.celda.split("|"); formReserva({ unidad, llegada: f < HD.hoy() ? HD.hoy() : f }); }
      if (e.target.closest("[data-ir-bloqueos]")) location.hash = "#/habitaciones";
    });
  }
  window.addEventListener("resize", () => { if (vista === "calendario") { const sc = $("[data-cal-scroll]"); if (sc) { const lw = innerWidth <= 900 ? 84 : 136; sc.style.setProperty("--cw", Math.max(innerWidth <= 900 ? 44 : 40, Math.floor((sc.clientWidth - lw - 2) / cal.dias)) + "px"); } } });

  /* ============================================================
     VISTA: RESERVAS (lista con filtros)
     ============================================================ */
  function filtrarReservas() {
    const q = filtros.q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    let l = RES.filter((r) => {
      if (q && ![r.codigo, r.cliente.nombre, r.cliente.correo, r.cliente.telefono, r.unidad].some((v) => norm(v).includes(q)) && !String(r.cliente.telefono).replace(/\D/g, "").includes(q.replace(/\D/g, "") || "§")) return false;
      if (filtros.estado === "pendientes" ? !(r.estado === "pendiente_pago" || r.estado === "pendiente_verificar") : filtros.estado && r.estado !== filtros.estado) return false;
      if (filtros.tipo && r.tipoId !== filtros.tipo) return false;
      if (filtros.metodo && r.metodo !== filtros.metodo) return false;
      if (filtros.desde && r.salida <= filtros.desde) return false;
      if (filtros.hasta && r.llegada > filtros.hasta) return false;
      return true;
    });
    const [campo, dir] = filtros.orden.split("-");
    l.sort((a, b) => { const x = campo === "creado" ? a.creado : a.llegada, y = campo === "creado" ? b.creado : b.llegada; return (x < y ? -1 : x > y ? 1 : 0) * (dir === "asc" ? 1 : -1); });
    return l;
  }
  function vReservas() {
    const sel = (nombre, etiqueta, opciones, valor) => '<div class="field"><label for="f-' + nombre + '">' + esc(etiqueta) + '</label><select class="select" id="f-' + nombre + '" data-filtro="' + nombre + '">' + opciones.map(([v, t]) => '<option value="' + esc(v) + '"' + (v === valor ? " selected" : "") + ">" + esc(t) + "</option>").join("") + "</select></div>";
    return '<div class="view-head"><div><h1>Reservas</h1><p>Busca por nombre, código, correo, teléfono o habitación.</p></div><div class="view-head__actions"><button class="btn btn--ghost btn--sm" type="button" data-csv-reservas>Exportar CSV</button></div></div>' +
      '<div class="filters" role="search">' +
      '<div class="field search-input"><label for="f-q">Buscar</label>' + I.buscar + '<input class="input" id="f-q" type="search" data-filtro="q" value="' + esc(filtros.q) + '" placeholder="Nombre, código, teléfono…" autocomplete="off"></div>' +
      '<div class="field"><label for="f-desde">Desde</label><input class="input" id="f-desde" type="date" data-filtro="desde" value="' + esc(filtros.desde) + '"></div>' +
      '<div class="field"><label for="f-hasta">Hasta</label><input class="input" id="f-hasta" type="date" data-filtro="hasta" value="' + esc(filtros.hasta) + '"></div>' +
      sel("estado", "Estado", [["", "Todos"], ["pendientes", "Pendientes (pago o verificar)"]].concat(Object.keys(HD.ESTADOS).map((k) => [k, tx(HD.ESTADOS[k])])), filtros.estado) +
      sel("tipo", "Habitación", [["", "Todas"]].concat(HD.tipos().map((t) => [t.id, tx(t.nombre)])), filtros.tipo) +
      sel("metodo", "Método de pago", [["", "Todos"]].concat(Object.keys(HD.METODOS).map((k) => [k, tx(HD.METODOS[k])])), filtros.metodo) +
      "</div><div data-lista-reservas>" + listaReservasHtml() + "</div>";
  }
  function listaReservasHtml() {
    const l = filtrarReservas(), vis = l.slice(0, filtros.limite);
    const activos = filtros.q || filtros.desde || filtros.hasta || filtros.estado || filtros.tipo || filtros.metodo;
    if (!l.length) return '<div class="card empty-state"><strong>' + (RES.length ? "Ninguna reserva coincide" : "Todavía no hay reservas") + "</strong><p>" + (RES.length ? "Prueba con otro filtro o búscala por su código." : "Las reservas del sitio web y las que crees aquí aparecerán en esta lista.") + "</p>" + (activos ? '<button class="btn btn--ghost btn--sm" type="button" data-limpiar>Quitar filtros</button>' : '<button class="btn btn--sm" type="button" data-nueva>Crear una reserva</button>') + "</div>";
    return '<div class="list-meta"><span>' + l.length + (l.length === 1 ? " reserva" : " reservas") + (activos ? ' · <button class="link link-btn" type="button" data-limpiar style="border:0;background:none;padding:0;font:inherit;color:var(--accent);cursor:pointer">Quitar filtros</button>' : "") + '</span><label class="check" style="min-height:auto">Ordenar <select class="select" data-orden style="min-height:36px;padding:4px 32px 4px 10px;width:auto;font-size:14px"><option value="llegada-desc"' + (filtros.orden === "llegada-desc" ? " selected" : "") + '>Llegada más reciente</option><option value="llegada-asc"' + (filtros.orden === "llegada-asc" ? " selected" : "") + '>Llegada más próxima</option><option value="creado-desc"' + (filtros.orden === "creado-desc" ? " selected" : "") + ">Creada recientemente</option></select></label></div>" +
      '<div class="card table-wrap res-table"><table class="table"><thead><tr><th scope="col">Código</th><th scope="col">Huésped</th><th scope="col">Habitación</th><th scope="col">Llegada</th><th scope="col">Noches</th><th scope="col">Estado</th><th scope="col">Pago</th><th scope="col" class="right">Total</th><th scope="col" class="right">Saldo</th></tr></thead><tbody>' +
      vis.map((r) => '<tr class="is-click" data-reserva="' + r.id + '"><td class="code"><button class="linkcell" type="button" data-reserva="' + r.id + '">' + esc(r.codigo) + '</button></td><td class="name" title="' + esc(r.cliente.nombre) + '">' + esc(r.cliente.nombre) + '<span class="sub">' + esc(r.cliente.telefono) + "</span></td><td>" + esc(r.unidad) + '<span class="sub">' + esc(nombreTipo(r.tipoId)) + "</span></td><td>" + esc(fechaCorta(r.llegada)) + '<span class="sub">al ' + esc(fechaCorta(r.salida)) + '</span></td><td class="num">' + HD.noches(r.llegada, r.salida) + "</td><td>" + estadoBadge(r.estado) + "</td><td>" + esc(tx(HD.METODOS[r.metodo])) + '</td><td class="num">' + HD.dinero(r.total) + '</td><td class="num">' + (HD.saldo(r) > 0 ? HD.dinero(HD.saldo(r)) : "—") + "</td></tr>").join("") +
      "</tbody></table></div>" +
      '<div class="cards-m">' + vis.map((r) => '<button class="res-card" type="button" data-reserva="' + r.id + '"><span class="res-card__top"><span class="res-card__name">' + esc(r.cliente.nombre) + "</span>" + estadoBadge(r.estado) + '</span><span class="res-card__meta">' + esc(r.codigo + " · " + r.unidad + " " + nombreTipo(r.tipoId)) + '</span><span class="res-card__bottom"><span>' + esc(fechaCorta(r.llegada) + " – " + fechaCorta(r.salida)) + '</span><span class="num">' + HD.dinero(r.total) + (HD.saldo(r) > 0 ? ' <small style="color:var(--muted);font-weight:400">· saldo ' + HD.dinero(HD.saldo(r)) + "</small>" : "") + "</span></span></button>").join("") + "</div>" +
      (l.length > vis.length ? '<div class="more"><button class="btn btn--ghost" type="button" data-mas-reservas>Mostrar ' + Math.min(25, l.length - vis.length) + " más de " + (l.length - vis.length) + "</button></div>" : "");
  }
  function enlazarReservas() {
    let espera;
    $$("[data-filtro]").forEach((el) => el.addEventListener(el.tagName === "SELECT" || el.type === "date" ? "change" : "input", () => {
      clearTimeout(espera);
      espera = setTimeout(() => { filtros[el.dataset.filtro] = el.value; filtros.limite = 25; refrescarLista(); }, el.type === "search" ? 160 : 0);
    }));
    $("[data-csv-reservas]").addEventListener("click", () => exportarReservas(filtrarReservas()));
    $("[data-lista-reservas]").addEventListener("click", (e) => {
      if (e.target.closest("[data-mas-reservas]")) { filtros.limite += 25; refrescarLista(); }
      if (e.target.closest("[data-limpiar]")) { Object.assign(filtros, { q: "", desde: "", hasta: "", estado: "", tipo: "", metodo: "", limite: 25 }); pintarVista(false); }
    });
    $("[data-lista-reservas]").addEventListener("change", (e) => { if (e.target.matches("[data-orden]")) { filtros.orden = e.target.value; refrescarLista(); } });
  }
  function refrescarLista() { const c = $("[data-lista-reservas]"); if (c) c.innerHTML = listaReservasHtml(); }
  function exportarReservas(lista) {
    const filas = [["Código", "Estado", "Tipo de habitación", "Habitación", "Llegada", "Salida", "Noches", "Adultos", "Niños", "Huésped", "Teléfono", "Correo", "Método de pago", "Origen", "Total", "Pagado", "Saldo", "Creada"]]
      .concat(lista.map((r) => [r.codigo, tx(HD.ESTADOS[r.estado]), nombreTipo(r.tipoId), r.unidad, r.llegada, r.salida, HD.noches(r.llegada, r.salida), r.adultos, r.ninos, r.cliente.nombre, r.cliente.telefono, r.cliente.correo, tx(HD.METODOS[r.metodo]), r.origen || "", r.total.toFixed(2), HD.pagado(r).toFixed(2), HD.saldo(r).toFixed(2), String(r.creado || "").slice(0, 10)]));
    HD.descargar("reservas-" + HD.hoy() + ".csv", HD.csv(filas), "text/csv;charset=utf-8");
  }

  /* ============================================================
     PANEL LATERAL (drawer)
     ============================================================ */
  const dlg = $("#dlg-panel");
  let origenFoco = null, panelActual = null;
  function abrirPanel(html, enlazar, desde) {
    $("[data-drawer]").innerHTML = html;
    if (!dlg.open) { origenFoco = desde || document.activeElement; dlg.classList.remove("is-closing"); dlg.showModal(); document.body.classList.add("no-scroll"); }
    const h = $("#panel-titulo"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    $(".drawer__body", dlg) && ($(".drawer__body", dlg).scrollTop = 0);
    if (enlazar) enlazar();
  }
  function cerrarPanel() {
    if (!dlg.open) return;
    panelActual = null;
    const fin = () => { dlg.classList.remove("is-closing"); dlg.close(); document.body.classList.remove("no-scroll"); if (origenFoco && document.contains(origenFoco)) origenFoco.focus(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fin();
    dlg.classList.add("is-closing"); setTimeout(fin, 170);
  }
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); cerrarPanel(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-cerrar-panel]")) cerrarPanel(); });
  const cabecera = (titulo, sub) => '<header class="drawer__head"><div style="min-width:0"><h2 id="panel-titulo">' + titulo + "</h2>" + (sub ? '<div class="sub">' + sub + "</div>" : "") + '</div><button class="icon-btn" type="button" data-cerrar-panel aria-label="Cerrar">' + I.cerrar + "</button></header>";

  async function guardarReserva(r, cambios, textoHistorial) {
    const historial = (r.historial || []).concat(textoHistorial ? [{ fecha: new Date().toISOString(), texto: textoHistorial }] : []);
    const nueva = await Datos.actualizar("reservas", r.id, Object.assign({}, cambios, { historial }));
    await cargar();
    pintarNav(); pintarVista(false);
    return nueva;
  }

  /* Comprobantes guardados en un almacenamiento privado: se abren con una URL temporal. */
  function verArchivos() {
    $$("[data-archivo]").forEach(async (a) => {
      const ruta = a.dataset.archivo;
      if (/^(data:|https?:|blob:)/.test(ruta)) return;
      try {
        const u = await Datos.urlArchivo(ruta);
        a.href = u; const img = a.querySelector("img"); if (img) img.src = u;
      } catch (e) { a.removeAttribute("href"); }
    });
  }

  /* ----- Detalle de reserva ----- */
  function abrirReserva(id, desde) {
    const r = reserva(id); if (!r) return aviso("No se encontró la reserva.", true);
    panelActual = { tipo: "reserva", id };
    const t = HD.tipo(r.tipoId), n = HD.noches(r.llegada, r.salida), q = HD.cotizar(r), saldo = HD.saldo(r), pagado = HD.pagado(r);
    const hoy = HD.hoy();
    const acciones = [];
    if (r.estado === "pendiente_verificar") acciones.push(['data-verificar', "Verificar transferencia", ""], ['data-estado="pendiente_pago"', "Rechazar comprobante", "btn--ghost"]);
    if (["confirmada", "pendiente_pago"].includes(r.estado)) acciones.push(['data-estado="checkin"', "Hacer check-in", r.llegada > hoy ? "btn--ghost" : ""]);
    if (r.estado === "checkin") acciones.push(['data-estado="checkout"', "Hacer check-out", ""]);
    if (["confirmada", "pendiente_pago"].includes(r.estado) && r.llegada <= hoy) acciones.push(['data-estado="no_show"', "No se presentó", "btn--ghost"]);
    if (["pendiente_pago", "pendiente_verificar", "confirmada"].includes(r.estado)) acciones.push(['data-estado="cancelada"', "Cancelar reserva", "btn--danger"]);
    if (["cancelada", "no_show"].includes(r.estado)) acciones.push(['data-estado="confirmada"', "Reactivar reserva", "btn--ghost"]);
    const html = cabecera(esc(r.cliente.nombre), '<span class="code" style="font-family:ui-monospace,Menlo,monospace">' + esc(r.codigo) + "</span>" + estadoBadge(r.estado) + "<span>" + esc(r.origen === "web" ? "Sitio web" : r.origen === "whatsapp" ? "WhatsApp" : r.origen === "recepcion" ? "Recepción" : r.origen || "") + "</span>") +
      '<div class="drawer__body">' +
      (acciones.length ? '<div class="quick">' + acciones.map(([a, txt, cl]) => '<button class="btn btn--sm ' + cl + '" type="button" ' + a + ">" + esc(txt) + "</button>").join("") + "</div>" : "") +
      '<div class="money"><div><span>Total</span><strong>' + HD.dinero(r.total) + '</strong></div><div class="is-paid"><span>Pagado</span><strong>' + HD.dinero(pagado) + '</strong></div><div class="' + (saldo > 0 ? "is-due" : "") + '"><span>Saldo</span><strong>' + HD.dinero(saldo) + "</strong></div></div>" +
      '<section class="block"><h3>Estadía</h3><dl class="kv">' +
      kv("Habitación", r.unidad + " · " + tx(t.nombre)) + kv("Huéspedes", r.adultos + (r.adultos === 1 ? " adulto" : " adultos") + (r.ninos ? ", " + r.ninos + (r.ninos === 1 ? " niño" : " niños") : "")) +
      kv("Llegada", HD.fmtFecha(r.llegada, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + " · " + HD.fmtHora(C.politicas.checkIn)) + kv("Salida", HD.fmtFecha(r.salida, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) + " · " + HD.fmtHora(C.politicas.checkOut)) +
      kv("Noches", String(n)) + kv("Extras", q.extras.length ? q.extras.map((x) => tx(x.nombre) + (x.modo === "trayecto" ? " ×" + x.cantidad : "")).join(", ") : "Ninguno") +
      "</dl>" + (r.nota ? '<p style="padding:12px 14px;border-radius:var(--r-s);background:var(--st-pendiente_pago-bg);color:var(--st-pendiente_pago);font-size:14.5px"><b>Nota del huésped:</b> ' + esc(r.nota) + "</p>" : "") +
      '<button class="btn btn--ghost btn--sm" type="button" data-mover style="justify-self:start">Mover fechas o habitación</button><div data-mover-form></div></section>' +
      '<section class="block"><h3>Huésped</h3><dl class="kv">' + kv("Teléfono", r.cliente.telefono) + kv("Correo", r.cliente.correo) + "</dl>" +
      '<div class="quick"><a class="btn btn--ghost btn--sm" href="https://wa.me/' + String(r.cliente.telefono).replace(/\D/g, "") + "?text=" + encodeURIComponent("Hola " + r.cliente.nombre.split(" ")[0] + ", le escribimos de " + C.nombre + " sobre su reserva " + r.codigo + ".") + '" target="_blank" rel="noopener">' + I.whatsapp.replace("<svg", '<svg width="18" height="18"') + "WhatsApp</a>" +
      '<a class="btn btn--ghost btn--sm" href="mailto:' + esc(r.cliente.correo) + "?subject=" + encodeURIComponent("Reserva " + r.codigo) + '">Correo</a>' + (r.clienteId ? '<button class="btn btn--ghost btn--sm" type="button" data-cliente="' + r.clienteId + '">Ficha del cliente</button>' : "") + "</div></section>" +
      (r.comprobante ? '<section class="block"><h3>Comprobante de transferencia</h3><div class="receipt"><a href="' + esc(r.comprobante) + '" data-archivo="' + esc(r.comprobante) + '" target="_blank" rel="noopener" aria-label="Abrir el comprobante en tamaño completo">' + (r.comprobante.startsWith("data:application/pdf") ? '<span class="badge badge--plain">PDF</span>' : '<img src="' + esc(r.comprobante) + '" alt="Comprobante de transferencia">') + '</a><div style="display:grid;gap:8px"><span class="muted" style="font-size:14px">Revisa que el monto (' + HD.dinero(r.anticipo || 0) + ") y el concepto (" + esc(r.codigo) + ") coincidan con el depósito en tu banco.</span>" + (r.estado === "pendiente_verificar" ? '<button class="btn btn--sm" type="button" data-verificar style="justify-self:start">Verificar y confirmar</button>' : "") + "</div></div></section>" : "") +
      '<section class="block"><h3>Pagos</h3>' + ((r.pagos || []).length ? '<ul class="pay-list">' + r.pagos.map((p) => "<li><span>" + esc(tx(HD.METODOS[p.metodo]) + " · " + fechaCorta(p.fecha)) + (p.nota ? '<span class="sub">' + esc(p.nota) + "</span>" : "") + "</span><strong>" + HD.dinero(p.monto) + "</strong></li>").join("") + "</ul>" : '<p class="muted" style="font-size:14.5px">Sin pagos registrados.</p>') +
      (saldo > 0 && !["cancelada", "no_show"].includes(r.estado) ? '<button class="btn btn--ghost btn--sm" type="button" data-pago style="justify-self:start">Registrar pago</button><div data-pago-form></div>' : "") + "</section>" +
      '<section class="block"><h3>Cambiar estado</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="sr-only" for="sel-estado">Estado</label><select class="select" id="sel-estado" style="flex:1 1 200px">' + Object.keys(HD.ESTADOS).map((k) => '<option value="' + k + '"' + (k === r.estado ? " selected" : "") + ">" + esc(tx(HD.ESTADOS[k])) + "</option>").join("") + '</select><button class="btn btn--ghost" type="button" data-aplicar-estado>Aplicar</button></div></section>' +
      '<section class="block"><h3>Historial</h3><ul class="history">' + (r.historial || []).slice().reverse().map((h) => '<li><time datetime="' + esc(h.fecha) + '">' + esc(fechaHora(h.fecha)) + "</time><span>" + esc(h.texto) + "</span></li>").join("") + "</ul></section>" +
      "</div>" +
      '<footer class="drawer__foot"><button class="btn btn--danger btn--sm" type="button" data-borrar>' + I.basura.replace("<svg", '<svg width="16" height="16"') + 'Eliminar</button><button class="btn btn--sm" type="button" data-cerrar-panel>Listo</button></footer>';
    abrirPanel(html, () => { enlazarDetalle(r); verArchivos(); }, desde);
  }
  const kv = (k, v) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>";

  function enlazarDetalle(r) {
    const cuerpo = $("[data-drawer]");
    $$("[data-estado]", cuerpo).forEach((b) => b.addEventListener("click", () => cambiarEstado(r, b.dataset.estado)));
    $("[data-aplicar-estado]", cuerpo).addEventListener("click", () => { const v = $("#sel-estado").value; if (v !== r.estado) cambiarEstado(r, v); });
    $$("[data-verificar]", cuerpo).forEach((b) => b.addEventListener("click", async () => {
      const monto = Math.min(HD.saldo(r), r.anticipo || HD.redondear(r.total * C.porcentajeAnticipo / 100));
      const pagos = (r.pagos || []).concat([{ id: "p-" + Date.now(), monto, metodo: "transferencia", fecha: HD.hoy(), nota: "Anticipo verificado" }]);
      await guardarReserva(r, { estado: "confirmada", pagos }, "Transferencia verificada: " + HD.dinero(monto) + " · confirmada");
      aviso("Transferencia verificada. Reserva confirmada.");
      abrirReserva(r.id);
    }));
    $("[data-borrar]", cuerpo).addEventListener("click", async () => {
      if (!confirm("¿Eliminar la reserva " + r.codigo + "? No se puede deshacer. Para conservar el registro, mejor cámbiala a Cancelada.")) return;
      await Datos.borrar("reservas", r.id); await cargar(); cerrarPanel(); pintarNav(); pintarVista(false);
      aviso("Reserva eliminada.");
    });
    const bp = $("[data-pago]", cuerpo);
    if (bp) bp.addEventListener("click", () => {
      bp.hidden = true;
      $("[data-pago-form]", cuerpo).innerHTML = '<form class="inline-form" data-form-pago novalidate>' +
        '<div class="field"><label for="p-monto">Monto</label><div class="money-input"><input class="input" id="p-monto" inputmode="decimal" value="' + HD.saldo(r).toFixed(2) + '" aria-describedby="e-monto"></div><p class="error" id="e-monto"></p></div>' +
        '<div class="field"><label for="p-metodo">Método</label><select class="select" id="p-metodo"><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta</option><option value="transferencia">Transferencia</option></select></div>' +
        '<div class="field"><label for="p-fecha">Fecha</label><input class="input" id="p-fecha" type="date" value="' + HD.hoy() + '" max="' + HD.hoy() + '"></div>' +
        '<div class="field"><label for="p-nota">Nota (opcional)</label><input class="input" id="p-nota" maxlength="120" placeholder="Ej. saldo al llegar"></div>' +
        '<div class="actions"><button class="btn btn--ghost btn--sm" type="button" data-cancelar-pago>Cancelar</button><button class="btn btn--sm" type="submit">Guardar pago</button></div></form>';
      $("#p-monto").focus(); $("#p-monto").select();
      $("[data-cancelar-pago]").addEventListener("click", () => { $("[data-pago-form]").innerHTML = ""; bp.hidden = false; bp.focus(); });
      $("[data-form-pago]").addEventListener("submit", async (e) => {
        e.preventDefault();
        const monto = HD.redondear(String($("#p-monto").value).replace(/[^\d.,]/g, "").replace(",", "."));
        const saldo = HD.saldo(r);
        if (!(monto > 0)) { $("#e-monto").textContent = "Escribe un monto mayor que cero."; $("#p-monto").setAttribute("aria-invalid", "true"); return $("#p-monto").focus(); }
        if (monto > saldo + 0.001) { $("#e-monto").textContent = "El saldo es " + HD.dinero(saldo) + ". No se puede cobrar más."; $("#p-monto").setAttribute("aria-invalid", "true"); return $("#p-monto").focus(); }
        const pagos = (r.pagos || []).concat([{ id: "p-" + Date.now(), monto, metodo: $("#p-metodo").value, fecha: $("#p-fecha").value || HD.hoy(), nota: $("#p-nota").value.trim() }]);
        const cambios = { pagos };
        let texto = "Pago registrado: " + HD.dinero(monto) + " (" + tx(HD.METODOS[$("#p-metodo").value]) + ")";
        if (["pendiente_pago", "pendiente_verificar"].includes(r.estado)) { cambios.estado = "confirmada"; texto += " · confirmada"; }
        await guardarReserva(r, cambios, texto);
        aviso(monto >= saldo ? "Pago registrado. La reserva quedó saldada." : "Pago parcial registrado. Saldo: " + HD.dinero(saldo - monto));
        abrirReserva(r.id);
      });
    });
    $("[data-mover]", cuerpo).addEventListener("click", (e) => { e.target.hidden = true; formMover(r); });
  }

  async function cambiarEstado(r, estado) {
    const nombres = (e) => tx(HD.ESTADOS[e]);
    if (estado === "checkout" && HD.saldo(r) > 0 && !confirm("Queda un saldo de " + HD.dinero(HD.saldo(r)) + ". ¿Hacer check-out de todos modos?")) return;
    if (estado === "cancelada" && !confirm("¿Cancelar la reserva " + r.codigo + "? La habitación quedará libre para esas fechas.")) return;
    if (estado === "checkin" && r.llegada > HD.hoy() && !confirm("La llegada es el " + fechaCorta(r.llegada) + ". ¿Hacer check-in de todos modos?")) return;
    if (HD.ESTADOS[estado].bloquea && !HD.bloquea(r)) {
      const c = HD.conflicto(Object.assign({}, r, { estado }), RES, BLO);
      if (c) return aviso("No se puede reactivar: la habitación " + r.unidad + " ya está " + (c.tipo === "bloqueo" ? "bloqueada" : "ocupada por " + c.con.cliente.nombre) + " en esas fechas. Muévela primero.", true);
    }
    await guardarReserva(r, { estado }, "Estado: " + nombres(r.estado) + " → " + nombres(estado));
    aviso("Estado cambiado a " + nombres(estado) + ".");
    abrirReserva(r.id);
  }

  /* ----- Mover fechas o habitación ----- */
  function opcionesUnidades(llegada, salida, actual, excluirId, adultos, ninos) {
    return HD.tipos().map((t) => '<optgroup label="' + esc(tx(t.nombre)) + " (hasta " + t.capacidad.max + ')">' + t.unidades.map((u) => {
      const libre = HD.esFecha(llegada) && HD.esFecha(salida) && salida > llegada ? HD.unidadLibre(u, llegada, salida, RES, BLO, excluirId) : true;
      const cabe = adultos == null || (adultos + ninos <= t.capacidad.max && adultos <= t.capacidad.adultos && ninos <= t.capacidad.ninos);
      return '<option value="' + u + '"' + (u === actual ? " selected" : "") + ">" + u + (libre ? "" : " · ocupada") + (cabe ? "" : " · no caben") + "</option>";
    }).join("") + "</optgroup>").join("");
  }
  function formMover(r) {
    const cont = $("[data-mover-form]");
    cont.innerHTML = '<form class="inline-form" data-form-mover novalidate>' +
      '<div class="field"><label for="m-llegada">Llegada</label><input class="input" id="m-llegada" type="date" value="' + r.llegada + '"></div>' +
      '<div class="field"><label for="m-salida">Salida</label><input class="input" id="m-salida" type="date" value="' + r.salida + '"></div>' +
      '<div class="field full"><label for="m-unidad">Habitación</label><select class="select" id="m-unidad" aria-describedby="m-estado">' + opcionesUnidades(r.llegada, r.salida, r.unidad, r.id, r.adultos, r.ninos) + '</select><p id="m-estado" aria-live="polite"></p></div>' +
      '<label class="check full"><input type="checkbox" id="m-recalcular" checked> Recalcular el total con las tarifas actuales</label>' +
      '<div class="full" data-m-calc></div>' +
      '<div class="actions"><button class="btn btn--ghost btn--sm" type="button" data-cancelar-mover>Cancelar</button><button class="btn btn--sm" type="submit">Guardar cambios</button></div></form>';
    const ll = $("#m-llegada"), sa = $("#m-salida"), un = $("#m-unidad"), rc = $("#m-recalcular");
    const revisar = () => {
      const llegada = ll.value, salida = sa.value, unidad = un.value, t = HD.tipoDeUnidad(unidad);
      let ok = true, msg = "";
      if (!HD.esFecha(llegada) || !HD.esFecha(salida) || salida <= llegada) { ok = false; msg = "La salida debe ser después de la llegada."; }
      else {
        const c = HD.conflicto(Object.assign({}, r, { llegada, salida, unidad, estado: HD.bloquea(r) ? r.estado : "confirmada" }), RES, BLO);
        if (c) { ok = false; msg = c.tipo === "bloqueo" ? "Esa habitación está bloqueada (" + (c.con.motivo || "mantenimiento") + ") del " + fechaCorta(c.con.desde) + " al " + fechaCorta(c.con.hasta) + "." : "Se cruza con la reserva de " + c.con.cliente.nombre + " (" + c.con.codigo + "), del " + fechaCorta(c.con.llegada) + " al " + fechaCorta(c.con.salida) + "."; }
        else if (r.adultos + r.ninos > t.capacidad.max || r.adultos > t.capacidad.adultos || r.ninos > t.capacidad.ninos) { ok = false; msg = "En " + tx(t.nombre) + " caben hasta " + t.capacidad.max + " personas."; }
        else msg = "Disponible: " + nochesTxt(HD.noches(llegada, salida)) + " en la " + unidad + ".";
      }
      $("#m-estado").className = ok ? "avail-ok" : "avail-no"; $("#m-estado").textContent = msg;
      const q = ok ? HD.cotizar({ tipoId: t.id, llegada, salida, adultos: r.adultos, ninos: r.ninos, extras: r.extras }) : null;
      $("[data-m-calc]").innerHTML = q && rc.checked ? '<div class="calc"><div class="row-l"><span>Total actual</span><span>' + HD.dinero(r.total) + '</span></div><div class="row-l tot"><span>Nuevo total</span><span>' + HD.dinero(q.total) + "</span></div></div>" : "";
      un.innerHTML = opcionesUnidades(llegada, salida, unidad, r.id, r.adultos, r.ninos);
      return ok ? q : null;
    };
    [ll, sa, un, rc].forEach((x) => x.addEventListener("change", revisar));
    revisar();
    ll.focus();
    $("[data-cancelar-mover]").addEventListener("click", () => { cont.innerHTML = ""; $("[data-mover]").hidden = false; $("[data-mover]").focus(); });
    $("[data-form-mover]").addEventListener("submit", async (e) => {
      e.preventDefault();
      await cargar();
      const q = revisar(); if (!q) return un.focus();
      const unidad = un.value, t = HD.tipoDeUnidad(unidad);
      const cambios = { llegada: ll.value, salida: sa.value, unidad, tipoId: t.id };
      if (rc.checked) { cambios.total = q.total; cambios.anticipo = q.anticipo; }
      await guardarReserva(r, cambios, "Movida: " + r.unidad + " " + fechaCorta(r.llegada) + "–" + fechaCorta(r.salida) + " → " + unidad + " " + fechaCorta(ll.value) + "–" + fechaCorta(sa.value) + (rc.checked && q.total !== r.total ? " · nuevo total " + HD.dinero(q.total) : ""));
      aviso("Reserva actualizada.");
      abrirReserva(r.id);
    });
  }

  /* ----- Nueva reserva manual ----- */
  function formReserva(pre) {
    panelActual = { tipo: "nueva" };
    const hoy = HD.hoy(), llegada = pre.llegada || hoy, salida = HD.sumarDias(llegada, 1);
    const cli = pre.clienteId ? CLI.find((c) => c.id === pre.clienteId) : null;
    const html = cabecera("Nueva reserva", "Para quien reserva por WhatsApp, por teléfono o llega sin reserva.") +
      '<form class="drawer__body" id="form-nueva" novalidate>' +
      '<section class="block"><h3>Estadía</h3><div class="form-cols">' +
      '<div class="field"><label for="n-llegada">Llegada</label><input class="input" id="n-llegada" type="date" value="' + llegada + '" aria-describedby="e-n-fechas"></div>' +
      '<div class="field"><label for="n-salida">Salida</label><input class="input" id="n-salida" type="date" value="' + salida + '" aria-describedby="e-n-fechas"></div>' +
      '<p class="error full" id="e-n-fechas"></p>' +
      '<div class="field"><label for="n-adultos">Adultos</label><select class="select" id="n-adultos">' + rango(1, 6, 2) + "</select></div>" +
      '<div class="field"><label for="n-ninos">Niños</label><select class="select" id="n-ninos">' + rango(0, 4, 0) + "</select></div>" +
      '<div class="field full"><label for="n-unidad">Habitación</label><select class="select" id="n-unidad" aria-describedby="n-disp">' + opcionesUnidades(llegada, salida, pre.unidad || "", null, 2, 0) + '</select><p id="n-disp" aria-live="polite"></p></div>' +
      "</div></section>" +
      '<section class="block"><h3>Extras</h3><div class="extras-adm">' + C.extras.map((x) => x.modo === "trayecto"
        ? '<div class="field"><label for="n-x-' + x.id + '">' + esc(tx(x.nombre)) + " (" + HD.dinero(x.precio) + ' por trayecto)</label><select class="select" id="n-x-' + x.id + '" data-n-extra="' + x.id + '"><option value="0">Sin traslado</option><option value="1">Solo ida</option><option value="2">Ida y vuelta</option></select></div>'
        : '<label class="check"><input type="checkbox" data-n-extra="' + x.id + '"> ' + esc(tx(x.nombre)) + " · " + HD.dinero(x.precio) + (x.modo === "persona_noche" ? " por persona y noche" : "") + "</label>").join("") + "</div></section>" +
      '<section class="block"><h3>Huésped</h3><div class="form-cols">' +
      '<div class="field full"><label for="n-nombre">Nombre completo</label><input class="input" id="n-nombre" list="lista-clientes" autocomplete="off" maxlength="120" value="' + esc(cli ? cli.nombre : "") + '" aria-describedby="e-n-nombre n-hint"><datalist id="lista-clientes">' + CLI.map((c) => '<option value="' + esc(c.nombre) + '">' + esc(c.telefono) + "</option>").join("") + '</datalist><p class="client-hint" id="n-hint" aria-live="polite"></p><p class="error" id="e-n-nombre"></p></div>' +
      '<div class="field"><label for="n-telefono">Teléfono</label><input class="input" id="n-telefono" type="tel" inputmode="tel" maxlength="24" value="' + esc(cli ? cli.telefono : "") + '" aria-describedby="e-n-telefono"><p class="error" id="e-n-telefono"></p></div>' +
      '<div class="field"><label for="n-correo">Correo (opcional)</label><input class="input" id="n-correo" type="email" inputmode="email" maxlength="120" autocapitalize="off" value="' + esc(cli ? cli.correo : "") + '" aria-describedby="e-n-correo"><p class="error" id="e-n-correo"></p></div>' +
      '<div class="field full"><label for="n-nota">Nota</label><textarea class="textarea" id="n-nota" maxlength="500"></textarea></div>' +
      "</div></section>" +
      '<section class="block"><h3>Estado y pago</h3><div class="form-cols">' +
      '<div class="field"><label for="n-origen">Cómo reservó</label><select class="select" id="n-origen"><option value="whatsapp">WhatsApp</option><option value="recepcion">Llegó sin reserva</option><option value="telefono">Teléfono</option><option value="correo">Correo</option></select></div>' +
      '<div class="field"><label for="n-estado">Estado</label><select class="select" id="n-estado"><option value="confirmada">Confirmada</option><option value="pendiente_pago">Pendiente de pago</option><option value="checkin">Check-in (ya está en el hotel)</option></select></div>' +
      '<div class="field"><label for="n-metodo">Método de pago</label><select class="select" id="n-metodo"><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="tarjeta">Tarjeta</option><option value="hotel">Pagará en el hotel</option></select></div>' +
      '<div class="field"><label for="n-pago">Pago recibido ahora</label><div class="money-input"><input class="input" id="n-pago" inputmode="decimal" value="0.00" aria-describedby="e-n-pago"></div><p class="error" id="e-n-pago"></p></div>' +
      '<div class="full" data-n-calc></div>' +
      "</div></section></form>" +
      '<footer class="drawer__foot"><button class="btn btn--ghost" type="button" data-cerrar-panel>Cancelar</button><button class="btn" type="submit" form="form-nueva">Crear reserva</button></footer>';
    abrirPanel(html, enlazarNueva);
  }
  const rango = (a, b, v) => Array.from({ length: b - a + 1 }, (_, i) => '<option value="' + (a + i) + '"' + (a + i === v ? " selected" : "") + ">" + (a + i) + "</option>").join("");

  function enlazarNueva() {
    const f = $("#form-nueva"), g = (id) => $("#n-" + id, f);
    const leer = () => {
      const extras = {};
      $$("[data-n-extra]", f).forEach((x) => { extras[x.dataset.nExtra] = x.type === "checkbox" ? x.checked : Number(x.value); });
      const unidad = g("unidad").value, t = HD.tipoDeUnidad(unidad);
      return { llegada: g("llegada").value, salida: g("salida").value, adultos: Number(g("adultos").value), ninos: Number(g("ninos").value), unidad, tipoId: t && t.id, extras };
    };
    const revisar = () => {
      const d = leer(), t = HD.tipo(d.tipoId), disp = g("disp");
      let ok = true;
      $("#e-n-fechas").textContent = "";
      if (!HD.esFecha(d.llegada) || !HD.esFecha(d.salida) || d.salida <= d.llegada) { $("#e-n-fechas").textContent = "La salida debe ser después de la llegada."; ok = false; disp.textContent = ""; }
      else if (!HD.unidadLibre(d.unidad, d.llegada, d.salida, RES, BLO)) {
        const c = HD.conflicto({ id: null, unidad: d.unidad, llegada: d.llegada, salida: d.salida }, RES, BLO);
        disp.className = "avail-no"; disp.textContent = "La " + d.unidad + " está " + (c && c.tipo === "bloqueo" ? "bloqueada" : "ocupada" + (c ? " por " + c.con.cliente.nombre : "")) + " en esas fechas. Libres: " + (HD.tipos().flatMap((x) => HD.unidadesLibres(x.id, d.llegada, d.salida, RES, BLO)).join(", ") || "ninguna") + ".";
        ok = false;
      } else if (d.adultos + d.ninos > t.capacidad.max || d.adultos > t.capacidad.adultos || d.ninos > t.capacidad.ninos) {
        disp.className = "avail-no"; disp.textContent = "En " + tx(t.nombre) + " caben hasta " + t.capacidad.max + " personas (" + t.capacidad.adultos + " adultos)."; ok = false;
      } else { disp.className = "avail-ok"; disp.textContent = "Disponible · " + nochesTxt(HD.noches(d.llegada, d.salida)); }
      const sel = g("unidad").value;
      g("unidad").innerHTML = opcionesUnidades(d.llegada, d.salida, sel, null, d.adultos, d.ninos);
      const q = ok ? HD.cotizar(d) : null;
      $("[data-n-calc]", f).innerHTML = q ? '<div class="calc">' + q.lineas.map((l) => '<div class="row-l"><span>' + nochesTxt(l.noches) + " × " + HD.dinero(l.precio) + (l.temporada ? " (" + esc(l.temporada) + ")" : "") + "</span><span>" + HD.dinero(l.precio * l.noches) + "</span></div>").join("") + q.extras.map((x) => '<div class="row-l"><span>' + esc(tx(x.nombre)) + "</span><span>" + HD.dinero(x.importe) + "</span></div>").join("") + '<div class="row-l tot"><span>Total</span><span>' + HD.dinero(q.total) + '</span></div><div class="row-l"><span>Anticipo sugerido (' + C.porcentajeAnticipo + " %)</span><span>" + HD.dinero(q.anticipo) + "</span></div></div>" : "";
      return q;
    };
    ["llegada", "salida", "adultos", "ninos", "unidad"].forEach((k) => g(k).addEventListener("change", revisar));
    $$("[data-n-extra]", f).forEach((x) => x.addEventListener("change", revisar));
    g("nombre").addEventListener("input", () => {
      const c = CLI.find((x) => x.nombre.toLowerCase() === g("nombre").value.trim().toLowerCase());
      g("hint").textContent = c ? "Cliente registrado: se usará su ficha." : "";
      if (c) { if (!g("telefono").value) g("telefono").value = c.telefono || ""; if (!g("correo").value) g("correo").value = c.correo || ""; }
      $("#e-n-nombre").textContent = ""; g("nombre").removeAttribute("aria-invalid");
    });
    ["telefono", "correo", "pago"].forEach((k) => g(k).addEventListener("input", () => { $("#e-n-" + k).textContent = ""; g(k).removeAttribute("aria-invalid"); }));
    g("estado").addEventListener("change", () => { if (g("estado").value === "checkin" && g("llegada").value !== HD.hoy()) { g("llegada").value = HD.hoy(); if (g("salida").value <= HD.hoy()) g("salida").value = HD.sumarDias(HD.hoy(), 1); revisar(); } });
    revisar();
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      await cargar();
      const q = revisar(), d = leer();
      let mal = false;
      const err = (k, m) => { $("#e-n-" + k).textContent = m; g(k).setAttribute("aria-invalid", "true"); mal = true; };
      if (g("nombre").value.trim().length < 3) err("nombre", "Escribe el nombre del huésped.");
      if (!HD.telefonoValido(g("telefono").value)) err("telefono", "Escribe un teléfono de al menos 8 dígitos.");
      if (g("correo").value.trim() && !HD.correoValido(g("correo").value)) err("correo", "El correo no es válido.");
      const pago = HD.redondear(String(g("pago").value).replace(/[^\d.,]/g, "").replace(",", ".") || 0);
      if (q && pago > q.total) err("pago", "El pago no puede ser mayor que el total (" + HD.dinero(q.total) + ").");
      if (!q || mal) { const x = $('[aria-invalid="true"]', f) || $(".avail-no", f) || $("#e-n-fechas:not(:empty)"); if (x) { x.scrollIntoView({ block: "center" }); if (x.focus) x.focus(); } if (!q) aviso("Revisa las fechas y la habitación.", true); return; }
      const datosCli = { nombre: g("nombre").value.trim().replace(/\s+/g, " "), telefono: g("telefono").value.trim(), correo: g("correo").value.trim() };
      const cliente = await HD.guardarCliente(datosCli);
      const metodo = g("metodo").value, estado = g("estado").value;
      const r = await Datos.crear("reservas", {
        codigo: HD.nuevoCodigo(RES), tipoId: d.tipoId, unidad: d.unidad, llegada: d.llegada, salida: d.salida, adultos: d.adultos, ninos: d.ninos, extras: d.extras,
        total: q.total, anticipo: q.anticipo, estado: pago > 0 && estado === "pendiente_pago" ? "confirmada" : estado, metodo, origen: g("origen").value,
        clienteId: cliente.id, cliente: datosCli, nota: g("nota").value.trim(), comprobante: null,
        pagos: pago > 0 ? [{ id: "p-" + Date.now(), monto: pago, metodo: metodo === "hotel" ? "efectivo" : metodo, fecha: HD.hoy(), nota: "Pago al registrar" }] : [],
        historial: [{ fecha: new Date().toISOString(), texto: "Reserva creada en el panel (" + g("origen").selectedOptions[0].textContent + ")" }]
      });
      await cargar(); pintarNav(); pintarVista(false);
      aviso("Reserva " + r.codigo + " creada.");
      abrirReserva(r.id);
    });
  }

  /* ============================================================
     VISTA: CLIENTES
     ============================================================ */
  let filtroClientes = "";
  function resumenCliente(c) {
    const rs = RES.filter((r) => r.clienteId === c.id);
    const estadias = rs.filter((r) => ["checkout", "checkin", "confirmada", "pendiente_pago", "pendiente_verificar"].includes(r.estado));
    const gastado = HD.redondear(rs.reduce((s, r) => s + HD.pagado(r), 0));
    const ultima = rs.filter((r) => HD.bloquea(r)).map((r) => r.llegada).sort().pop();
    return { rs, estadias: estadias.length, gastado, ultima };
  }
  function vClientes() {
    return '<div class="view-head"><div><h1>Clientes</h1><p>Se registran solos con cada reserva. Busca por nombre, teléfono o correo.</p></div><div class="view-head__actions"><button class="btn btn--ghost btn--sm" type="button" data-csv-clientes>Exportar CSV</button></div></div>' +
      '<div class="filters" style="grid-template-columns:minmax(0,420px)" role="search"><div class="field search-input"><label for="c-q">Buscar cliente</label>' + I.buscar + '<input class="input" id="c-q" type="search" value="' + esc(filtroClientes) + '" placeholder="Nombre, teléfono o correo" autocomplete="off"></div></div><div data-lista-clientes>' + listaClientesHtml() + "</div>";
  }
  function clientesFiltrados() {
    const q = filtroClientes.trim().toLowerCase();
    return CLI.filter((c) => !q || [c.nombre, c.telefono, c.correo].some((v) => String(v || "").toLowerCase().includes(q)))
      .map((c) => Object.assign({ c }, resumenCliente(c))).sort((a, b) => b.gastado - a.gastado);
  }
  function listaClientesHtml() {
    const l = clientesFiltrados();
    if (!l.length) return '<div class="card empty-state"><strong>' + (CLI.length ? "Ningún cliente coincide" : "Aún no hay clientes") + "</strong><p>" + (CLI.length ? "Revisa cómo escribiste el nombre o busca por teléfono." : "Cada reserva nueva crea la ficha del cliente.") + "</p></div>";
    return '<div class="list-meta"><span>' + l.length + (l.length === 1 ? " cliente" : " clientes") + "</span></div>" +
      '<div class="card table-wrap res-table"><table class="table"><thead><tr><th scope="col">Cliente</th><th scope="col">Contacto</th><th scope="col" class="right">Estadías</th><th scope="col" class="right">Total gastado</th><th scope="col">Última estadía</th></tr></thead><tbody>' +
      l.map((x) => '<tr class="is-click" data-cliente="' + x.c.id + '"><td class="name"><button class="linkcell" type="button" data-cliente="' + x.c.id + '">' + esc(x.c.nombre) + "</button>" + (x.c.notas ? '<span class="sub">' + esc(x.c.notas) + "</span>" : "") + "</td><td>" + esc(x.c.telefono || "") + '<span class="sub">' + esc(x.c.correo || "") + '</span></td><td class="num">' + x.estadias + '</td><td class="num">' + HD.dinero(x.gastado) + "</td><td>" + (x.ultima ? esc(fechaCorta(x.ultima)) : "—") + "</td></tr>").join("") + "</tbody></table></div>" +
      '<div class="cards-m">' + l.map((x) => '<button class="res-card" type="button" data-cliente="' + x.c.id + '"><span class="res-card__top"><span class="res-card__name">' + esc(x.c.nombre) + '</span><span class="num" style="font-weight:600">' + HD.dinero(x.gastado) + '</span></span><span class="res-card__meta">' + esc(x.c.telefono || "") + (x.c.correo ? " · " + esc(x.c.correo) : "") + '</span><span class="res-card__bottom"><span>' + x.estadias + (x.estadias === 1 ? " estadía" : " estadías") + "</span><span>" + (x.ultima ? "Última: " + esc(fechaCorta(x.ultima)) : "") + "</span></span></button>").join("") + "</div>";
  }
  function enlazarClientes() {
    $("#c-q").addEventListener("input", (e) => { filtroClientes = e.target.value; $("[data-lista-clientes]").innerHTML = listaClientesHtml(); });
    $("[data-csv-clientes]").addEventListener("click", () => {
      const filas = [["Nombre", "Teléfono", "Correo", "Estadías", "Total gastado", "Última estadía", "Notas"]].concat(clientesFiltrados().map((x) => [x.c.nombre, x.c.telefono, x.c.correo, x.estadias, x.gastado.toFixed(2), x.ultima || "", x.c.notas || ""]));
      HD.descargar("clientes-" + HD.hoy() + ".csv", HD.csv(filas), "text/csv;charset=utf-8");
    });
  }
  function abrirCliente(id, desde) {
    const c = CLI.find((x) => x.id === id); if (!c) return aviso("No se encontró el cliente.", true);
    const s = resumenCliente(c);
    const html = cabecera(esc(c.nombre), s.estadias + (s.estadias === 1 ? " estadía" : " estadías") + " · " + HD.dinero(s.gastado) + " pagados") +
      '<form class="drawer__body" id="form-cliente" novalidate>' +
      '<section class="block"><h3>Datos</h3><div class="form-cols">' +
      '<div class="field full"><label for="cl-nombre">Nombre</label><input class="input" id="cl-nombre" maxlength="120" value="' + esc(c.nombre) + '" aria-describedby="e-cl-nombre"><p class="error" id="e-cl-nombre"></p></div>' +
      '<div class="field"><label for="cl-telefono">Teléfono</label><input class="input" id="cl-telefono" type="tel" maxlength="24" value="' + esc(c.telefono || "") + '"></div>' +
      '<div class="field"><label for="cl-correo">Correo</label><input class="input" id="cl-correo" type="email" maxlength="120" value="' + esc(c.correo || "") + '" aria-describedby="e-cl-correo"><p class="error" id="e-cl-correo"></p></div>' +
      '<div class="field full"><label for="cl-notas">Notas internas</label><textarea class="textarea" id="cl-notas" maxlength="1000" placeholder="Preferencias, alergias, ocasiones especiales…">' + esc(c.notas || "") + "</textarea></div></div></section>" +
      '<section class="block"><h3>Historial de estadías</h3>' + (s.rs.length ? '<ul class="rows card" style="overflow:hidden">' + s.rs.slice().sort((a, b) => (a.llegada < b.llegada ? 1 : -1)).map((r) => '<li><button class="row" type="button" data-reserva="' + r.id + '"><span class="row__name">' + esc(fechaCorta(r.llegada) + " – " + HD.fmtFecha(r.salida, { day: "numeric", month: "short", year: "numeric" })) + '</span><span class="row__side">' + estadoBadge(r.estado) + '<span class="row__amount">' + HD.dinero(HD.pagado(r)) + '</span></span><span class="row__meta">' + esc(r.codigo + " · " + r.unidad + " " + nombreTipo(r.tipoId)) + "</span></button></li>").join("") + "</ul>" : '<p class="muted">Sin estadías.</p>') +
      '<button class="btn btn--ghost btn--sm" type="button" data-nueva-cliente style="justify-self:start">Nueva reserva para este cliente</button></section></form>' +
      '<footer class="drawer__foot"><button class="btn btn--ghost" type="button" data-cerrar-panel>Cerrar</button><button class="btn" type="submit" form="form-cliente">Guardar cambios</button></footer>';
    abrirPanel(html, () => {
      $("[data-nueva-cliente]").addEventListener("click", () => formReserva({ clienteId: c.id }));
      $("#form-cliente").addEventListener("submit", async (e) => {
        e.preventDefault();
        const nombre = $("#cl-nombre").value.trim(), correo = $("#cl-correo").value.trim();
        if (nombre.length < 3) { $("#e-cl-nombre").textContent = "Escribe el nombre."; $("#cl-nombre").setAttribute("aria-invalid", "true"); return $("#cl-nombre").focus(); }
        if (correo && !HD.correoValido(correo)) { $("#e-cl-correo").textContent = "El correo no es válido."; $("#cl-correo").setAttribute("aria-invalid", "true"); return $("#cl-correo").focus(); }
        await Datos.actualizar("clientes", c.id, { nombre, telefono: $("#cl-telefono").value.trim(), correo, notas: $("#cl-notas").value.trim() });
        await cargar(); pintarVista(false);
        aviso("Cliente guardado."); abrirCliente(c.id);
      });
    }, desde);
  }

  /* ============================================================
     VISTA: HABITACIONES Y PRECIOS
     ============================================================ */
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function selectorMD(id, mmdd) {
    const [m, d] = (mmdd || "01-01").split("-").map(Number);
    return '<div class="md"><select class="select" id="' + id + '-m" aria-label="Mes">' + MESES.map((n, i) => '<option value="' + (i + 1) + '"' + (i + 1 === m ? " selected" : "") + ">" + n + "</option>").join("") + '</select><select class="select" id="' + id + '-d" aria-label="Día">' + rango(1, 31, d) + "</select></div>";
  }
  function vHabitaciones() {
    const hoy = HD.hoy(), temps = HD.temporadas(), tHoy = HD.temporadaDe(hoy);
    const bloqueos = BLO.filter((b) => b.hasta >= hoy).sort((a, b) => (a.desde < b.desde ? -1 : 1));
    return '<div class="view-head"><div><h1>Habitaciones y precios</h1><p>Hoy rige: ' + esc(tHoy ? tHoy.nombre + " (" + (tHoy.ajuste > 0 ? "+" : "") + tHoy.ajuste + " %)" : "tarifa normal") + ".</p></div></div>" +
      '<div class="settings">' +
      '<section class="card" aria-labelledby="h-tarifas"><div class="card__head"><h2 id="h-tarifas">Tarifa normal por noche</h2></div>' +
      HD.tipos().map((t) => '<div class="rate-row"><div><strong>' + esc(tx(t.nombre)) + "</strong><span>Habitaciones " + esc(t.unidades.join(", ")) + '</span></div><span class="hide-m">Hasta ' + t.capacidad.max + " personas · " + esc(tx(t.camas)) + '</span><div class="money-input"><label class="sr-only" for="pr-' + t.id + '">Tarifa de ' + esc(tx(t.nombre)) + '</label><input class="input" id="pr-' + t.id + '" inputmode="decimal" data-precio="' + t.id + '" value="' + t.precio + '"></div><span class="hide-m num">Hoy ' + HD.dinero(HD.tarifaNoche(t.id, hoy).precio, true) + "</span></div>").join("") +
      '<p class="error-text" data-err-precios style="padding:0 18px"></p><div class="card__foot"><button class="btn btn--sm" type="button" data-guardar-precios>Guardar tarifas</button></div></section>' +
      '<section class="card" aria-labelledby="h-temp"><div class="card__head"><h2 id="h-temp">Temporadas</h2><span class="muted" style="font-size:13.5px">El ajuste sube o baja la tarifa normal</span></div><div data-temporadas>' +
      temps.map((s, i) => filaTemporada(s, i)).join("") +
      '</div><p class="error-text" data-err-temp style="padding:0 18px"></p><div class="card__foot"><button class="btn btn--ghost btn--sm" type="button" data-agregar-temp>Agregar temporada</button><button class="btn btn--sm" type="button" data-guardar-temp>Guardar temporadas</button></div></section>' +
      '<section class="card" id="bloqueos" aria-labelledby="h-bloq"><div class="card__head"><h2 id="h-bloq">Fechas bloqueadas</h2><span class="muted" style="font-size:13.5px">Mantenimiento o uso interno: no se pueden reservar</span></div>' +
      (bloqueos.length ? bloqueos.map((b) => '<div class="block-row"><strong>Hab. ' + esc(b.unidad) + "</strong><span>" + esc(fechaCorta(b.desde) + " – " + HD.fmtFecha(b.hasta, { day: "numeric", month: "short", year: "numeric" })) + (b.motivo ? '<span class="muted" style="display:block;font-size:13.5px">' + esc(b.motivo) + "</span>" : "") + '</span><button class="btn btn--danger btn--sm" type="button" data-quitar-bloqueo="' + b.id + '">Quitar</button></div>').join("") : '<p class="empty">No hay fechas bloqueadas.</p>') +
      '<form class="block-form" data-form-bloqueo novalidate><div class="field"><label for="b-unidad">Habitación</label><select class="select" id="b-unidad">' + HD.unidades().map((u) => '<option value="' + u.id + '">' + u.id + " · " + esc(nombreTipo(u.tipoId)) + "</option>").join("") + '</select></div><div class="field"><label for="b-desde">Desde</label><input class="input" id="b-desde" type="date" min="' + hoy + '" value="' + hoy + '"></div><div class="field"><label for="b-hasta">Hasta (incluido)</label><input class="input" id="b-hasta" type="date" min="' + hoy + '" value="' + HD.sumarDias(hoy, 1) + '"></div><div class="field full"><label for="b-motivo">Motivo</label><input class="input" id="b-motivo" maxlength="80" placeholder="Ej. pintura, reparación del aire"></div><button class="btn btn--sm" type="submit">Bloquear fechas</button><p class="error-text full" data-err-bloqueo style="grid-column:1/-1"></p></form></section>' +
      "</div>";
  }
  function filaTemporada(s, i) {
    return '<div class="season-row" data-temp="' + i + '"><div class="field full"><label for="t' + i + '-nombre">Nombre</label><input class="input" id="t' + i + '-nombre" maxlength="40" value="' + esc(s.nombre || "") + '"></div><div class="field"><label for="t' + i + '-desde-m">Desde</label>' + selectorMD("t" + i + "-desde", s.desde) + '</div><div class="field"><label for="t' + i + '-hasta-m">Hasta</label>' + selectorMD("t" + i + "-hasta", s.hasta) + '</div><div class="field"><label for="t' + i + '-ajuste">Ajuste %</label><input class="input" id="t' + i + '-ajuste" inputmode="numeric" value="' + (s.ajuste != null ? s.ajuste : 0) + '"></div><button class="icon-btn del" type="button" data-quitar-temp="' + i + '" aria-label="Quitar temporada ' + esc(s.nombre || "") + '">' + I.basura + "</button></div>";
  }
  function leerTemporadas() {
    return $$("[data-temp]").map((row) => {
      const i = row.dataset.temp, p = (n) => String(n).padStart(2, "0");
      return { id: "t-" + i + "-" + Date.now().toString(36), nombre: $("#t" + i + "-nombre").value.trim(), desde: p($("#t" + i + "-desde-m").value) + "-" + p($("#t" + i + "-desde-d").value), hasta: p($("#t" + i + "-hasta-m").value) + "-" + p($("#t" + i + "-hasta-d").value), ajuste: Number(String($("#t" + i + "-ajuste").value).replace(",", ".")) };
    });
  }
  async function guardarAjustes(cambios) {
    const actual = (await Datos.obtener("ajustes", "tarifas")) || null;
    if (actual) await Datos.actualizar("ajustes", "tarifas", cambios);
    else await Datos.crear("ajustes", Object.assign({ id: "tarifas", precios: {}, temporadas: null }, cambios));
    await cargar();
  }
  function enlazarHabitaciones() {
    $("[data-guardar-precios]").addEventListener("click", async () => {
      const precios = {}; let mal = null;
      $$("[data-precio]").forEach((i) => { const v = Number(String(i.value).replace(",", ".")); i.removeAttribute("aria-invalid"); if (!(v > 0) || v > 100000) { mal = mal || i; i.setAttribute("aria-invalid", "true"); } else precios[i.dataset.precio] = HD.redondear(v); });
      if (mal) { $("[data-err-precios]").textContent = "Cada tarifa debe ser un número mayor que cero."; return mal.focus(); }
      $("[data-err-precios]").textContent = "";
      await guardarAjustes({ precios });
      pintarVista(false); aviso("Tarifas guardadas. El sitio público ya muestra los precios nuevos.");
    });
    $("[data-agregar-temp]").addEventListener("click", () => {
      const cont = $("[data-temporadas]"), i = cont.children.length + Date.now() % 1000;
      cont.insertAdjacentHTML("beforeend", filaTemporada({ nombre: "", desde: "01-01", hasta: "01-07", ajuste: 10 }, i));
      $("#t" + i + "-nombre").focus();
    });
    $("[data-temporadas]").addEventListener("click", (e) => { const b = e.target.closest("[data-quitar-temp]"); if (b) b.closest("[data-temp]").remove(); });
    $("[data-guardar-temp]").addEventListener("click", async () => {
      const temps = leerTemporadas();
      const mala = temps.findIndex((s) => !s.nombre || isNaN(s.ajuste) || s.ajuste < -90 || s.ajuste > 300);
      if (mala >= 0) { $("[data-err-temp]").textContent = "Cada temporada necesita un nombre y un ajuste entre −90 % y 300 %."; return; }
      $("[data-err-temp]").textContent = "";
      await guardarAjustes({ temporadas: temps });
      pintarVista(false); aviso("Temporadas guardadas.");
    });
    $$("[data-quitar-bloqueo]").forEach((b) => b.addEventListener("click", async () => { await Datos.borrar("bloqueos", b.dataset.quitarBloqueo); await cargar(); pintarVista(false); aviso("Bloqueo quitado."); }));
    $("[data-form-bloqueo]").addEventListener("submit", async (e) => {
      e.preventDefault();
      const unidad = $("#b-unidad").value, desde = $("#b-desde").value, hasta = $("#b-hasta").value, err = $("[data-err-bloqueo]");
      if (!HD.esFecha(desde) || !HD.esFecha(hasta) || hasta < desde) { err.textContent = "La fecha final debe ser igual o posterior a la inicial."; return; }
      await cargar();
      const choques = RES.filter((r) => r.unidad === unidad && HD.bloquea(r) && HD.seCruzan(desde, HD.sumarDias(hasta, 1), r.llegada, r.salida));
      if (choques.length) { err.textContent = "No se puede bloquear: hay " + choques.length + (choques.length === 1 ? " reserva" : " reservas") + " en esas fechas (" + choques.map((r) => r.cliente.nombre + ", " + fechaCorta(r.llegada)).join("; ") + "). Muévelas primero."; return; }
      await Datos.crear("bloqueos", { unidad, desde, hasta, motivo: $("#b-motivo").value.trim() || "Mantenimiento" });
      await cargar(); pintarVista(false); aviso("Fechas bloqueadas para la habitación " + unidad + ".");
    });
  }

  /* ============================================================
     VISTA: REPORTES
     ============================================================ */
  function mesesPeriodo() {
    const d = new Date(), out = [];
    for (let i = periodoReportes - 2; i >= -1; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push({ a: x.getFullYear(), m: x.getMonth(), futuro: i < 0, actual: i === 0 }); }
    return out;
  }
  function datosReportes() {
    const meses = mesesPeriodo();
    const inicio = claveMes(meses[0].a, meses[0].m) + "-01", ult = meses[meses.length - 1], finExcl = HD.aTexto(new Date(ult.a, ult.m + 1, 1));
    const ocup = meses.map((x) => Object.assign({}, x, ocupacionMes(x.a, x.m)));
    const ing = meses.map((x) => Object.assign({}, x, { v: ingresosMes(x.a, x.m) }));
    const pagos = pagosDe((p) => p.fecha >= inicio && p.fecha < finExcl);
    const porMetodo = {}; pagos.forEach((p) => { porMetodo[p.metodo] = HD.redondear((porMetodo[p.metodo] || 0) + Number(p.monto)); });
    const totalPagos = HD.redondear(Object.values(porMetodo).reduce((s, v) => s + v, 0));
    const porTipo = {};
    RES.filter((r) => HD.bloquea(r)).forEach((r) => {
      const a = r.llegada > inicio ? r.llegada : inicio, b = r.salida < finExcl ? r.salida : finExcl;
      const n = HD.noches(a, b); if (n > 0) porTipo[r.tipoId] = (porTipo[r.tipoId] || 0) + n;
    });
    const noches = Object.values(porTipo).reduce((s, v) => s + v, 0);
    const vendidoNoches = RES.filter((r) => HD.bloquea(r) && r.llegada >= inicio && r.llegada < finExcl);
    const adr = vendidoNoches.length ? vendidoNoches.reduce((s, r) => s + HD.cotizar(r).alojamiento, 0) / vendidoNoches.reduce((s, r) => s + HD.noches(r.llegada, r.salida), 0) : 0;
    return { meses, ocup, ing, porMetodo, totalPagos, porTipo, noches, adr, ocupProm: ocup.reduce((s, x) => s + x.pct, 0) / ocup.length };
  }
  const etiquetaMes = (x) => MESES[x.m].slice(0, 3) + (x.m === 0 ? " " + String(x.a).slice(2) : "");
  function barrasV(datos, valor, fmt, desc) {
    const max = Math.max(1, ...datos.map(valor));
    return '<div class="chart"><div class="vbars" role="img" aria-label="' + esc(desc + ": " + datos.map((x) => MESES[x.m] + " " + fmt(valor(x))).join("; ")) + '">' + datos.map((x, i) => '<div class="vbar' + (x.actual ? " is-now" : "") + (x.futuro ? " is-future" : "") + '"><span class="vbar__v">' + esc(fmt(valor(x))) + '</span><span class="vbar__b" style="height:' + Math.max(1, (valor(x) / max) * 160) + "px;animation-delay:" + i * 30 + 'ms"></span></div>').join("") + '</div><div class="vlabels" aria-hidden="true">' + datos.map((x) => '<span class="' + (x.actual ? "is-now" : "") + '">' + esc(etiquetaMes(x)) + "</span>").join("") + '</div><p class="chart-note"><span><i></i>Meses cerrados y en curso</span><span><i class="f"></i>Próximo mes (reservado hasta hoy)</span></p></div>';
  }
  function barrasH(items, total, fmt) {
    if (!items.length || !total) return '<p class="empty" style="border:0;padding:6px 0 0">Sin datos en este periodo.</p>';
    return '<div class="hbars">' + items.map((x, i) => '<div class="hbar"><div class="hbar__top"><span>' + esc(x.nombre) + "</span><span>" + esc(fmt(x.v)) + " · " + Math.round((x.v / total) * 100) + ' %</span></div><div class="hbar__track"><div class="hbar__fill" style="width:' + (x.v / total) * 100 + "%;animation-delay:" + i * 40 + 'ms"></div></div></div>').join("") + "</div>";
  }
  function vReportes() {
    const d = datosReportes();
    const metodos = Object.keys(d.porMetodo).map((k) => ({ nombre: tx(HD.METODOS[k]) || k, v: d.porMetodo[k] })).sort((a, b) => b.v - a.v);
    const tipos = Object.keys(d.porTipo).map((k) => ({ nombre: nombreTipo(k), v: d.porTipo[k] })).sort((a, b) => b.v - a.v);
    const ingTotal = d.ing.reduce((s, x) => s + x.v, 0);
    const card = (id, titulo, cuerpo) => '<section class="card" aria-labelledby="h-' + id + '"><div class="card__head"><h2 id="h-' + id + '">' + esc(titulo) + '</h2><button class="btn btn--ghost btn--sm" type="button" data-csv="' + id + '">CSV</button></div>' + cuerpo + "</section>";
    return '<div class="view-head"><div><h1>Reportes</h1><p>' + esc(MESES[d.meses[0].m] + " " + d.meses[0].a + " a " + MESES[d.meses[d.meses.length - 1].m] + " " + d.meses[d.meses.length - 1].a) + '.</p></div><div class="view-head__actions"><div class="seg" role="group" aria-label="Periodo"><button type="button" data-periodo="6" aria-pressed="' + (periodoReportes === 6) + '">6 meses</button><button type="button" data-periodo="12" aria-pressed="' + (periodoReportes === 12) + '">12 meses</button></div><button class="btn btn--ghost btn--sm" type="button" data-csv-reservas-todas>Exportar todas las reservas</button></div></div>' +
      '<div class="kpis"><div class="card kpi"><span class="kpi__label">Ingresos del periodo</span><span class="kpi__value">' + HD.dinero(ingTotal, true) + '</span><span class="kpi__sub">Pagos recibidos</span></div><div class="card kpi"><span class="kpi__label">Noches vendidas</span><span class="kpi__value">' + d.noches + '</span><span class="kpi__sub">Sin canceladas ni no presentados</span></div><div class="card kpi"><span class="kpi__label">Ocupación promedio</span><span class="kpi__value">' + pct(d.ocupProm) + '</span><span class="kpi__sub">' + totalUnidades() + ' habitaciones</span></div><div class="card kpi"><span class="kpi__label">Tarifa promedio por noche</span><span class="kpi__value">' + HD.dinero(d.adr, true) + '</span><span class="kpi__sub">Solo alojamiento</span></div></div>' +
      '<div class="reports">' +
      card("ocupacion", "Ocupación por mes", barrasV(d.ocup, (x) => Math.round(x.pct * 100), (v) => v + "%", "Ocupación por mes")) +
      card("ingresos", "Ingresos por mes", barrasV(d.ing, (x) => x.v, (v) => (v >= 1000 ? "$" + (v / 1000).toFixed(1) + "k" : HD.dinero(v, true)), "Ingresos por mes")) +
      card("metodos", "Métodos de pago", '<div class="chart">' + barrasH(metodos, d.totalPagos, (v) => HD.dinero(v, true)) + "</div>") +
      card("tipos", "Habitaciones más reservadas", '<div class="chart">' + barrasH(tipos, d.noches, (v) => v + (v === 1 ? " noche" : " noches")) + "</div>") +
      "</div>";
  }
  function enlazarReportes() {
    $$("[data-periodo]").forEach((b) => b.addEventListener("click", () => { periodoReportes = Number(b.dataset.periodo); pintarVista(false); }));
    $("[data-csv-reservas-todas]").addEventListener("click", () => exportarReservas(RES.slice().sort((a, b) => (a.llegada < b.llegada ? -1 : 1))));
    $$("[data-csv]").forEach((b) => b.addEventListener("click", () => {
      const d = datosReportes(), k = b.dataset.csv, mes = (x) => claveMes(x.a, x.m);
      let filas;
      if (k === "ocupacion") filas = [["Mes", "Noches vendidas", "Ocupación %"]].concat(d.ocup.map((x) => [mes(x), x.noches, (x.pct * 100).toFixed(1)]));
      if (k === "ingresos") filas = [["Mes", "Ingresos"]].concat(d.ing.map((x) => [mes(x), x.v.toFixed(2)]));
      if (k === "metodos") filas = [["Método", "Monto", "%"]].concat(Object.keys(d.porMetodo).map((m) => [tx(HD.METODOS[m]), d.porMetodo[m].toFixed(2), ((d.porMetodo[m] / d.totalPagos) * 100).toFixed(1)]));
      if (k === "tipos") filas = [["Habitación", "Noches", "%"]].concat(Object.keys(d.porTipo).map((t) => [nombreTipo(t), d.porTipo[t], ((d.porTipo[t] / d.noches) * 100).toFixed(1)]));
      HD.descargar("reporte-" + k + "-" + HD.hoy() + ".csv", HD.csv(filas), "text/csv;charset=utf-8");
    }));
  }

  /* ---------- Sincronía con el sitio público abierto en otra pestaña ---------- */
  window.addEventListener("storage", async (e) => {
    if (!e.key || !e.key.startsWith("hotel-demo:") || !sesionActiva()) return;
    await cargar(); pintarNav(); pintarVista(false);
    if (panelActual && panelActual.tipo === "reserva" && dlg.open) abrirReserva(panelActual.id);
  });

  /* ---------- Inicio ---------- */
  (async function iniciar() {
    pintarMarca();
    try { await HD.asegurarDatos(); } catch (e) { aviso(e.message, true); }
    if (sesionActiva()) await entrar(); else mostrarLogin();
  })();
})();
