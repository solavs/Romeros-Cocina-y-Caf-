/* Sitio público: contenido desde config.js, buscador, habitaciones y flujo de reserva. */
(function () {
  const C = HD.cfg, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = HD.esc, tx = HD.tx;
  document.documentElement.classList.add("js");

  /* ---------- Textos ---------- */
  function t(clave, vars) {
    let s = (TEXTOS[HD.idioma] && TEXTOS[HD.idioma][clave]) || TEXTOS.es[clave] || clave;
    if (vars) Object.keys(vars).forEach((k) => { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }
  const plural = (n, uno, varios, extra) => (n === 1 ? t(uno, extra) : t(varios, Object.assign({ n, a: n }, extra)));

  const I = {
    personas: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7.5" cy="6.5" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 17c.4-3 2.6-5 5.5-5s5.1 2 5.5 5M13.5 9.5a2.5 2.5 0 1 0-1-4.8M15 12c1.7.5 2.8 2 3 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    cama: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 15V5m0 7h16v3m0-3v-2a2 2 0 0 0-2-2H9v4M5.5 10.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    area: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h14v14H3zM3 8h5V3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mas: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v14M3 10h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    menos: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    suma: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    candado: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    subir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tick: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* ---------- Estado ---------- */
  let RESERVAS = [], BLOQUEOS = [];
  let busqueda = null; // { llegada, salida, adultos, ninos } cuando el visitante buscó
  const nuevaReserva = () => ({
    paso: 1, llegada: "", salida: "", adultos: 2, ninos: 0, tipoId: "", extras: { desayuno: false, traslado: 0, decoracion: false },
    cliente: { nombre: "", telefono: "", correo: "" }, nota: "", metodo: C.pagos.tarjeta ? "tarjeta" : C.pagos.transferencia ? "transferencia" : "hotel",
    tarjeta: { numero: "", nombre: "", vence: "", cvc: "" }, comprobante: null, reserva: null, tocado: false
  });
  let R = nuevaReserva();
  const maxPersonas = Math.max(...C.habitaciones.map((h) => h.capacidad.max));
  const maxAdultos = Math.max(...C.habitaciones.map((h) => h.capacidad.adultos));
  const maxNinos = Math.max(...C.habitaciones.map((h) => h.capacidad.ninos));

  async function cargarDatos() {
    [RESERVAS, BLOQUEOS] = await Promise.all([Datos.listar("reservas"), Datos.listar("bloqueos")]);
    await HD.cargarAjustes();
  }

  /* ---------- Avisos ---------- */
  function aviso(texto, malo) {
    const cont = $("[data-toasts]"), el = document.createElement("div");
    el.className = "toast" + (malo ? " toast--bad" : ""); el.textContent = texto;
    cont.appendChild(el);
    setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 200); }, 3600);
  }

  /* ---------- Contenido fijo desde config ---------- */
  function pintarTextos() {
    document.documentElement.lang = HD.idioma;
    $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    $$("[data-nombre]").forEach((el) => { el.textContent = C.nombre; });
    $$("[data-lema]").forEach((el) => { el.textContent = tx(C.lema); });
    $$("[data-direccion]").forEach((el) => { el.textContent = tx(C.contacto.direccion); });
    $("[data-idioma]").setAttribute("aria-label", t("idioma.aria"));
    $("[data-menu]").setAttribute("aria-label", document.body.classList.contains("menu-open") ? t("nav.cerrar") : t("nav.menu"));
    $("[data-wa-float]").setAttribute("aria-label", t("wa.flotante"));
    $("[data-cerrar-reserva]").setAttribute("aria-label", t("res.cerrar"));
    const logo = $("[data-logo]");
    if (logo && C.logo) logo.src = HD.ruta(C.logo);
    else if (logo) logo.outerHTML = '<span class="brand__logo brand__mark" aria-hidden="true">' + esc(C.nombre.trim().charAt(0).toUpperCase()) + "</span>";

    const desde = Math.min(...HD.tipos().map(HD.precioDesde));
    $("[data-hechos]").innerHTML =
      "<span>" + esc(t("hero.desde", { precio: HD.dinero(desde, true) })) + "</span>" +
      "<span>" + esc(t("hero.entrada", { hora: HD.fmtHora(C.politicas.checkIn) })) + "</span>";

    // Frase del momento "word-highlight" (assets/moments): el módulo parte las palabras
    const frase = tx(C.frase).split(/(\*[^*]+\*)/).filter(Boolean).map((parte) =>
      /^\*.*\*$/.test(parte) ? "<strong>" + esc(parte.slice(1, -1)) + "</strong>" : esc(parte)).join("");
    const pFrase = $("[data-frase]");
    pFrase.removeAttribute("aria-label");
    pFrase.innerHTML = frase;
    montarFrase();

    $("[data-servicios]").innerHTML = C.servicios.map((s) =>
      '<article class="service"><figure class="photo-frame"><img src="' + HD.foto(s.foto) + '" srcset="' + HD.foto(s.foto) + " 800w, " + HD.foto(s.foto, 1600) + ' 1600w" sizes="(min-width: 900px) 62vw, 100vw" alt="' + esc(tx(s.titulo)) + '" width="800" height="1000" loading="lazy" data-source="stand-in"></figure>' +
      "<h3>" + esc(tx(s.titulo)) + "</h3><p>" + esc(tx(s.texto)) + "</p></article>").join("");
    $("[data-servicios-lista]").innerHTML = C.serviciosLista.map((s) => "<li>" + I.check + "<span>" + esc(tx(s)) + "</span></li>").join("");

    $("[data-como-llegar]").textContent = tx(C.contacto.comoLlegar);
    $("[data-recepcion]").textContent = tx(C.contacto.horarioRecepcion);
    const q = C.contacto.lat != null ? C.contacto.lat + "," + C.contacto.lng : C.contacto.busquedaMapa || tx(C.contacto.direccion);
    $("[data-waze]").href = C.contacto.lat != null ? "https://waze.com/ul?ll=" + q + "&navigate=yes" : "https://waze.com/ul?q=" + encodeURIComponent(q) + "&navigate=yes";
    $("[data-maps]").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);

    $("[data-checkin]").textContent = HD.fmtHora(C.politicas.checkIn);
    $("[data-checkout]").textContent = HD.fmtHora(C.politicas.checkOut);
    $("[data-politicas]").innerHTML = C.politicas.lista.map((p) => "<div><dt>" + esc(tx(p.titulo)) + "</dt><dd>" + esc(tx(p.texto)) + "</dd></div>").join("");
    $("[data-preguntas]").innerHTML = C.preguntas.map((p) =>
      "<details><summary><span>" + esc(tx(p.p)) + "</span>" + I.mas + "</summary><p>" + esc(tx(p.r)) + "</p></details>").join("");

    const wa = HD.linkWhatsApp(t("wa.hola"));
    $("[data-wa-link]").href = wa; $("[data-wa-float]").href = wa;
    $("[data-wa-visible]").textContent = C.contacto.whatsappVisible;
    $("[data-telefono]").textContent = C.contacto.telefonoVisible;
    const correo = $("[data-correo]"); correo.textContent = C.contacto.correo; correo.href = "mailto:" + C.contacto.correo;
    $("[data-credito]").textContent = C.creditoFotos || "";
    $$("[data-demo]").forEach((el) => { el.hidden = !C.datos.modoDemo; });
    if (!C.datos.modoDemo) document.documentElement.style.setProperty("--banner-real", "0px");
  }

  /* ---------- Cabecera, menú e idioma ---------- */
  const topbar = $("#topbar");
  function medirCabecera() {
    const h = topbar.offsetHeight, b = $(".demo-banner").offsetHeight;
    document.documentElement.style.setProperty("--top-h", h + "px");
    document.documentElement.style.setProperty("--banner-real", (C.datos.modoDemo ? b : 0) + "px");
  }
  const waFlotante = $("[data-wa-float]");
  function alHacerScroll() {
    topbar.classList.toggle("is-solid", window.scrollY > 40);
    // El botón flotante aparece al dejar atrás el buscador, para no taparlo en el celular.
    waFlotante.classList.toggle("is-shown", fB.getBoundingClientRect().bottom < 0 || innerWidth > 900);
  }
  window.addEventListener("scroll", alHacerScroll, { passive: true });
  window.addEventListener("resize", medirCabecera);

  const btnMenu = $("[data-menu]");
  function menu(abrir) {
    document.body.classList.toggle("menu-open", abrir);
    document.body.classList.toggle("no-scroll", abrir);
    btnMenu.setAttribute("aria-expanded", String(abrir));
    btnMenu.setAttribute("aria-label", abrir ? t("nav.cerrar") : t("nav.menu"));
  }
  btnMenu.addEventListener("click", () => menu(!document.body.classList.contains("menu-open")));
  $$("#menu a").forEach((a) => a.addEventListener("click", () => menu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("menu-open")) { menu(false); btnMenu.focus(); } });
  window.matchMedia("(min-width: 1081px)").addEventListener("change", (m) => { if (m.matches) menu(false); });

  $("[data-idioma]").addEventListener("click", () => {
    HD.idioma = HD.idioma === "es" ? "en" : "es";
    try { localStorage.setItem("hotel:idioma", HD.idioma); } catch (e) {}
    pintarTodo();
    if ($("#dlg-reserva").open) pintarPaso(false);
  });

  /* ---------- Buscador ---------- */
  const fB = $("#buscador");
  function llenarSelect(sel, desde, hasta, valor) {
    sel.innerHTML = "";
    for (let i = desde; i <= hasta; i++) sel.add(new Option(String(i), String(i), false, i === valor));
  }
  function prepararBuscador() {
    const hoy = HD.hoy(), lim = HD.sumarDias(hoy, C.politicas.diasMaximosAntelacion);
    const ll = fB.llegada, sa = fB.salida;
    ll.min = hoy; ll.max = lim; sa.min = HD.sumarDias(hoy, 1); sa.max = HD.sumarDias(lim, C.politicas.nochesMaximas);
    if (!ll.value) ll.value = HD.sumarDias(hoy, 1);
    if (!sa.value) sa.value = HD.sumarDias(ll.value, 2);
    llenarSelect(fB.adultos, 1, maxAdultos, Number(fB.adultos.value) || 2);
    llenarSelect(fB.ninos, 0, maxNinos, Number(fB.ninos.value) || 0);
  }
  fB.llegada.addEventListener("change", () => {
    const ll = fB.llegada.value;
    if (HD.esFecha(ll)) { fB.salida.min = HD.sumarDias(ll, 1); if (!fB.salida.value || fB.salida.value <= ll) fB.salida.value = HD.sumarDias(ll, 2); }
  });
  function validarFechas(llegada, salida) {
    const hoy = HD.hoy();
    if (!HD.esFecha(llegada) || !HD.esFecha(salida)) return t("res.err.falta");
    if (llegada < hoy) return t("res.err.pasado");
    if (salida <= llegada) return t("res.err.fechas");
    if (HD.noches(llegada, salida) > C.politicas.nochesMaximas) return t("res.err.max", { n: C.politicas.nochesMaximas });
    if (HD.noches(hoy, llegada) > C.politicas.diasMaximosAntelacion) return t("res.err.lejos", { n: C.politicas.diasMaximosAntelacion });
    return "";
  }
  fB.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = { llegada: fB.llegada.value, salida: fB.salida.value, adultos: Number(fB.adultos.value), ninos: Number(fB.ninos.value) };
    const err = validarFechas(d.llegada, d.salida);
    $("[data-buscar-error]").textContent = err;
    fB.llegada.setAttribute("aria-invalid", String(!!err && (!HD.esFecha(d.llegada) || d.llegada < HD.hoy())));
    fB.salida.setAttribute("aria-invalid", String(!!err && !(fB.llegada.getAttribute("aria-invalid") === "true")));
    if (err) return;
    fB.llegada.removeAttribute("aria-invalid"); fB.salida.removeAttribute("aria-invalid");
    await cargarDatos();
    busqueda = d;
    pintarHabitaciones();
    $("#habitaciones").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });

  function textoHuespedes(a, n) {
    return plural(a, "res.huesped", "res.huespedes") + (n ? ", " + plural(n, "res.nino", "res.ninos") : "");
  }
  function estadoTipo(tipo, d) {
    const personas = d.adultos + d.ninos;
    if (personas > tipo.capacidad.max || d.adultos > tipo.capacidad.adultos || d.ninos > tipo.capacidad.ninos) return { ok: false, clase: "is-no", texto: t("hab.nocabe", { n: tipo.capacidad.max }) };
    const libres = HD.unidadesLibres(tipo.id, d.llegada, d.salida, RESERVAS, BLOQUEOS).length;
    if (!libres) return { ok: false, clase: "is-no", texto: t("hab.sin") };
    if (libres === 1) return { ok: true, clase: "is-few", texto: t("hab.queda"), libres };
    if (libres <= 2) return { ok: true, clase: "is-few", texto: t("hab.quedan", { n: libres }), libres };
    return { ok: true, clase: "is-ok", texto: t("hab.libre"), libres };
  }

  /* ---------- Habitaciones ---------- */
  function pintarHabitaciones() {
    const tipos = HD.tipos();
    $("[data-hab-sub]").textContent = busqueda
      ? t("hab.sub.fechas", { a: HD.fmtFecha(busqueda.llegada, { day: "numeric", month: "long" }), b: HD.fmtFecha(busqueda.salida, { day: "numeric", month: "long" }), h: textoHuespedes(busqueda.adultos, busqueda.ninos) })
      : t("hab.sub", { n: HD.unidades().length, t: tipos.length });
    const html = tipos.map((h) => {
      const est = busqueda ? estadoTipo(h, busqueda) : null;
      const am = h.amenidades.slice(0, 4).map((a) => "<li>" + esc(tx(C.amenidades[a])) + "</li>").join("") + (h.amenidades.length > 4 ? "<li>+" + (h.amenidades.length - 4) + "</li>" : "");
      const precio = busqueda ? HD.cotizar({ tipoId: h.id, llegada: busqueda.llegada, salida: busqueda.salida }).alojamiento / HD.noches(busqueda.llegada, busqueda.salida) : HD.precioDesde(h);
      return '<article class="room' + (est && !est.ok ? " is-unavailable" : "") + '">' +
        '<button class="room__photo-btn" type="button" data-ver="' + h.id + '" aria-label="' + esc(t("hab.detalles") + ": " + tx(h.nombre)) + '">' +
        '<figure class="room__photo photo-frame"><img src="' + HD.foto(h.fotos[0]) + '" srcset="' + HD.foto(h.fotos[0]) + " 800w, " + HD.foto(h.fotos[0], 1600) + ' 1600w" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" alt="" width="800" height="600" loading="lazy" data-source="stand-in"></figure></button>' +
        '<div class="room__body"><h3 class="room__name">' + esc(tx(h.nombre)) + "</h3>" +
        '<p class="room__desc">' + esc(tx(h.descripcion)) + "</p>" +
        '<p class="room__meta"><span>' + I.personas + esc(h.capacidad.max === 1 ? t("hab.persona") : t("hab.personas", { n: h.capacidad.max })) + "</span><span>" + I.cama + esc(tx(h.camas)) + "</span><span>" + I.area + esc(t("hab.m2", { n: h.metros })) + "</span></p>" +
        '<ul class="room__amen" aria-label="' + esc(t("hab.amenidades")) + '">' + am + "</ul>" +
        '<div class="room__foot"><div class="price"><span class="price__from">' + esc(busqueda ? "" : t("hab.desde")) + '</span><span class="price__value num">' + HD.dinero(precio, precio % 1 === 0) + '</span><span class="price__unit">' + esc(t("hab.noche")) + "</span></div>" +
        (est ? '<span class="room__avail ' + est.clase + '">' + esc(est.texto) + "</span>" : "") +
        '<div class="room__actions"><button class="btn btn--block" type="button" data-elegir="' + h.id + '"' + (est && !est.ok ? " disabled" : "") + ">" + esc(t("hab.elegir")) + "</button></div></div></div></article>";
    }).join("");
    const nota = '<aside class="room-note"><div><h3>' + esc(HD.idioma === "en" ? "Travelling as a group?" : "¿Vienen en grupo?") + "</h3><p>" +
      esc(HD.idioma === "en" ? "For more than one room or long stays, message the front desk and we'll put the booking together for you." : "Para más de una habitación o estadías largas, escribe a recepción y armamos la reserva contigo.") +
      '</p></div><a class="btn btn--ghost" href="#contacto">' + esc(HD.idioma === "en" ? "Contact the front desk" : "Escribir a recepción") + "</a></aside>";
    $("[data-habitaciones]").innerHTML = html + (tipos.length % 3 !== 0 ? nota : "");
  }
  document.addEventListener("click", (e) => {
    const ver = e.target.closest("[data-ver]"); if (ver) return abrirDetalle(ver.dataset.ver, ver);
    const el = e.target.closest("[data-elegir]"); if (el) return abrirReserva({ tipoId: el.dataset.elegir });
    if (e.target.closest("[data-abrir-reserva]")) { menu(false); return abrirReserva({}); }
    if (e.target.closest("[data-reiniciar]")) return reiniciar();
  });

  /* ---------- Detalle de habitación ---------- */
  const dlgHab = $("#dlg-habitacion");
  let origenFoco = null;
  function abrirDetalle(id, desde) {
    const h = HD.tipo(id); if (!h) return;
    origenFoco = desde;
    const fotos = h.fotos;
    $("[data-detalle]").innerHTML =
      '<div class="rd-gallery"><div class="rd-gallery__main"><img data-rd-main src="' + HD.foto(fotos[0], 1600) + '" alt="' + esc(tx(h.nombre)) + '" width="1600" height="1067"></div>' +
      '<div class="rd-gallery__thumbs">' + fotos.map((f, i) => '<button type="button" data-rd-foto="' + f + '" aria-pressed="' + (i === 0) + '" aria-label="' + (HD.idioma === "en" ? "Photo " : "Foto ") + (i + 1) + '"><img src="' + HD.foto(f) + '" alt="" width="72" height="54" loading="lazy"></button>').join("") + "</div></div>" +
      '<div class="rd-info"><div class="rd-info__top"><h2 id="rd-titulo">' + esc(tx(h.nombre)) + '</h2><button class="icon-btn" type="button" data-rd-cerrar aria-label="' + esc(t("res.cerrar").replace(/reserva|booking/i, "").trim() || "Cerrar") + '">' + I.cerrar + "</button></div>" +
      "<p>" + esc(tx(h.descripcion)) + "</p>" +
      '<p class="room__meta"><span>' + I.personas + esc(t("hab.personas", { n: h.capacidad.max })) + "</span><span>" + I.cama + esc(tx(h.camas)) + "</span><span>" + I.area + esc(t("hab.m2", { n: h.metros })) + "</span></p>" +
      "<ul>" + h.amenidades.map((a) => "<li>" + I.check + esc(tx(C.amenidades[a])) + "</li>").join("") + "</ul>" +
      '<div class="price"><span class="price__from">' + esc(t("hab.desde")) + '</span><span class="price__value num">' + HD.dinero(HD.precioDesde(h), true) + '</span><span class="price__unit">' + esc(t("hab.noche")) + "</span></div>" +
      '<button class="btn btn--block" type="button" data-elegir="' + h.id + '">' + esc(t("hab.elegir")) + "</button></div>";
    abrirDialogo(dlgHab);
  }
  dlgHab.addEventListener("click", (e) => {
    const f = e.target.closest("[data-rd-foto]");
    if (f) { $("[data-rd-main]", dlgHab).src = HD.foto(f.dataset.rdFoto, 1600); $$("[data-rd-foto]", dlgHab).forEach((b) => b.setAttribute("aria-pressed", String(b === f))); }
    if (e.target.closest("[data-rd-cerrar]") || e.target === dlgHab) cerrarDialogo(dlgHab);
    if (e.target.closest("[data-elegir]")) cerrarDialogo(dlgHab, true);
  });
  dlgHab.addEventListener("cancel", (e) => { e.preventDefault(); cerrarDialogo(dlgHab); });

  function abrirDialogo(d) {
    d.classList.remove("is-closing");
    d.showModal();
    document.body.classList.add("no-scroll");
  }
  function cerrarDialogo(d, sinFoco) {
    if (!d.open) return;
    const fin = () => { d.classList.remove("is-closing"); d.close(); if (!$("dialog[open]")) document.body.classList.remove("no-scroll"); if (!sinFoco && origenFoco && document.contains(origenFoco)) origenFoco.focus(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return fin();
    d.classList.add("is-closing");
    setTimeout(fin, 170);
  }

  /* ============================================================
     FLUJO DE RESERVA
     ============================================================ */
  const dlg = $("#dlg-reserva"), panel = $("[data-panel]"), form = $("#form-reserva");
  const PASOS = 6;

  async function abrirReserva({ tipoId }) {
    await cargarDatos();
    if (!dlg.open || R.paso === 6) R = nuevaReserva();
    const base = busqueda || (HD.esFecha(fB.llegada.value) ? { llegada: fB.llegada.value, salida: fB.salida.value, adultos: Number(fB.adultos.value), ninos: Number(fB.ninos.value) } : null);
    if (base) Object.assign(R, { llegada: base.llegada, salida: base.salida, adultos: base.adultos, ninos: base.ninos });
    if (tipoId) R.tipoId = tipoId;
    R.paso = 1;
    if (tipoId && busqueda && !validarFechas(R.llegada, R.salida)) {
      const est = estadoTipo(HD.tipo(tipoId), R);
      R.paso = est.ok ? 3 : 2; // ya eligió fechas y habitación
    }
    origenFoco = document.activeElement;
    $("#bk-titulo").textContent = t("res.titulo", { hotel: C.nombre });
    dlg.classList.remove("sum-open");
    abrirDialogo(dlg);
    try { history.pushState({ reserva: true }, ""); } catch (e) {}
    pintarPaso(true);
  }
  function hayDatos() { return R.paso > 1 && R.paso < 6 && (R.tocado || R.tipoId); }
  function cerrarReserva(desdeHistorial) {
    if (procesando) return;
    if (hayDatos() && !confirm(t("res.confirmarCierre"))) { if (desdeHistorial) try { history.pushState({ reserva: true }, ""); } catch (e) {} return; }
    if (!desdeHistorial && history.state && history.state.reserva) { cerrandoPorBoton = true; history.back(); }
    cerrarDialogo(dlg);
    if (R.paso === 6) R = nuevaReserva();
  }
  let cerrandoPorBoton = false;
  window.addEventListener("popstate", () => {
    if (cerrandoPorBoton) { cerrandoPorBoton = false; return; }
    if (dlg.open) cerrarReserva(true);
  });
  $("[data-cerrar-reserva]").addEventListener("click", () => cerrarReserva(false));
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); cerrarReserva(false); });
  $("[data-resumen-toggle]").addEventListener("click", () => {
    const abierto = dlg.classList.toggle("sum-open");
    $("[data-resumen-toggle]").setAttribute("aria-expanded", String(abierto));
    $("[data-resumen-toggle] .summary-toggle__label").textContent = abierto ? t("res.ocultarResumen") : t("res.total");
  });
  $("[data-atras]").addEventListener("click", () => irA(R.paso - 1));
  $("[data-siguiente]").addEventListener("click", () => siguiente());
  form.addEventListener("submit", (e) => { e.preventDefault(); siguiente(); });

  function irA(n, adelante) {
    if (n < 1 || n > 5 || procesando) return;
    R.paso = n;
    pintarPaso(adelante !== false && n > 1 ? true : "back");
  }

  function pintarPasos() {
    $("[data-pasos]").innerHTML = Array.from({ length: PASOS }, (_, i) => {
      const n = i + 1, estado = n < R.paso ? "is-done" : n === R.paso ? "is-current" : "";
      const puede = n < R.paso && R.paso < 6;
      return '<li class="' + estado + '"><button type="button" data-ir="' + n + '"' + (puede ? "" : " disabled") + (n === R.paso ? ' aria-current="step"' : "") + '><span class="n">' + (n < R.paso ? I.tick.replace("<svg", '<svg width="12" height="12"') : n) + "</span>" + esc(t("paso." + n)) + "</button></li>";
    }).join("");
    $("[data-paso-movil]").textContent = t("paso.de", { n: R.paso }) + " · " + t("paso." + R.paso);
    $("[data-paso-barra]").style.transform = "scaleX(" + R.paso / PASOS + ")";
  }
  $("[data-pasos]").addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b && !b.disabled) irA(Number(b.dataset.ir), false); });

  function pintarPaso(animar) {
    $("#bk-titulo").textContent = t("res.titulo", { hotel: C.nombre });
    pintarPasos();
    const f = { 1: paso1, 2: paso2, 3: paso3, 4: paso4, 5: paso5, 6: paso6 }[R.paso];
    panel.innerHTML = f();
    panel.classList.remove("is-entering", "is-back");
    if (animar) { void panel.offsetWidth; panel.classList.add(animar === "back" ? "is-back" : "is-entering"); }
    form.scrollTop = 0;
    pintarResumen();
    // Pie: botones
    const atras = $("[data-atras]"), sig = $("[data-siguiente]");
    atras.hidden = R.paso === 1 || R.paso === 6;
    atras.textContent = t("res.atras");
    sig.hidden = false; sig.disabled = false;
    if (R.paso === 5) sig.textContent = R.metodo === "tarjeta" ? t("res.pagar", { monto: HD.dinero(cot().anticipo) }) : t("res.confirmar");
    else if (R.paso === 6) sig.textContent = t("conf.cerrar");
    else sig.textContent = t("res.continuar");
    $("[data-pie]").classList.toggle("is-final", R.paso === 6);
    if (animar && animar !== true) panel.focus({ preventScroll: true });
    else if (animar === true) { const h = $(".panel-title", panel); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
    enlazarPaso();
  }

  const cot = () => HD.cotizar({ tipoId: R.tipoId, llegada: R.llegada, salida: R.salida, adultos: R.adultos, ninos: R.ninos, extras: R.extras });

  /* ----- Paso 1: fechas y huéspedes ----- */
  function stepper(nombre, valor, min, max) {
    return '<div class="stepper" data-stepper="' + nombre + '"><button type="button" data-menos aria-label="−1"' + (valor <= min ? " disabled" : "") + ">" + I.menos + '</button><output class="num" aria-live="polite" id="out-' + nombre + '">' + valor + '</output><button type="button" data-mas aria-label="+1"' + (valor >= max ? " disabled" : "") + ">" + I.suma + "</button></div>";
  }
  function paso1() {
    const hoy = HD.hoy();
    return '<h3 class="panel-title">' + esc(t("res.p1.titulo")) + "</h3>" +
      '<div class="form-grid">' +
      '<div class="field"><label for="r-llegada">' + esc(t("buscar.llegada")) + '</label><input class="input" id="r-llegada" name="llegada" type="date" min="' + hoy + '" value="' + esc(R.llegada) + '" aria-describedby="e-llegada"><p class="error" id="e-llegada"></p></div>' +
      '<div class="field"><label for="r-salida">' + esc(t("buscar.salida")) + '</label><input class="input" id="r-salida" name="salida" type="date" min="' + HD.sumarDias(R.llegada && R.llegada >= hoy ? R.llegada : hoy, 1) + '" value="' + esc(R.salida) + '" aria-describedby="e-salida"><p class="error" id="e-salida"></p></div>' +
      '<div class="full">' +
      '<div class="guest-row"><div><div class="label" id="l-adultos">' + esc(t("buscar.adultos")) + '</div><div class="help">' + (HD.idioma === "en" ? "13 years and over" : "13 años o más") + "</div></div>" + stepper("adultos", R.adultos, 1, maxAdultos).replace('data-stepper="adultos"', 'data-stepper="adultos" role="group" aria-labelledby="l-adultos"') + "</div>" +
      '<div class="guest-row"><div><div class="label" id="l-ninos">' + esc(t("buscar.ninos")) + '</div><div class="help">' + (HD.idioma === "en" ? "Up to 12 years" : "Hasta 12 años") + "</div></div>" + stepper("ninos", R.ninos, 0, maxNinos).replace('data-stepper="ninos"', 'data-stepper="ninos" role="group" aria-labelledby="l-ninos"') + "</div>" +
      '<p class="error" id="e-huespedes" style="margin-top:10px"></p>' +
      "</div></div>" +
      (R.llegada && R.salida && R.salida > R.llegada ? '<p class="panel-lead" style="margin:18px 0 0">' + esc(plural(HD.noches(R.llegada, R.salida), "res.noche", "res.noches")) + " · " + esc(t("res.entrada", { f: HD.fmtCorta(R.llegada), h: HD.fmtHora(C.politicas.checkIn) })) + "</p>" : "");
  }

  /* ----- Paso 2: habitación ----- */
  function paso2() {
    const tipos = HD.tipos(), n = HD.noches(R.llegada, R.salida);
    const estados = tipos.map((h) => ({ h, est: estadoTipo(h, R) }));
    if (R.tipoId && !estados.find((x) => x.h.id === R.tipoId && x.est.ok)) R.tipoId = "";
    let aviso = "";
    if (!estados.some((x) => x.est.ok)) {
      const cabe = tipos.filter((h) => R.adultos + R.ninos <= h.capacidad.max && R.adultos <= h.capacidad.adultos && R.ninos <= h.capacidad.ninos);
      const cercanas = [];
      cabe.forEach((h) => HD.fechasCercanas(h.id, R.llegada, n, RESERVAS, BLOQUEOS, 3).forEach((f) => { if (!cercanas.some((c) => c.llegada === f.llegada)) cercanas.push(f); }));
      cercanas.sort((a, b) => (a.llegada < b.llegada ? -1 : 1));
      aviso = '<div class="alert alert--warn" role="status">' + esc(t("res.ningunaHab", { h: textoHuespedes(R.adultos, R.ninos) })) +
        (cercanas.length ? '<div style="margin-top:8px;font-weight:400">' + esc(t("res.cercanas")) + '</div><div class="chips">' + cercanas.slice(0, 4).map((f) => '<button class="chip-btn" type="button" data-fechas="' + f.llegada + "|" + f.salida + '">' + esc(HD.fmtFecha(f.llegada, { day: "numeric", month: "short" }) + " – " + HD.fmtFecha(f.salida, { day: "numeric", month: "short" })) + "</button>").join("") + "</div>" : "") + "</div>";
    }
    return '<h3 class="panel-title">' + esc(t("res.p2.titulo")) + '</h3><p class="panel-lead">' + esc(HD.fmtFecha(R.llegada, { day: "numeric", month: "long" }) + " – " + HD.fmtFecha(R.salida, { day: "numeric", month: "long" }) + " · " + plural(n, "res.noche", "res.noches") + " · " + textoHuespedes(R.adultos, R.ninos)) + "</p>" + aviso +
      '<div class="options" role="radiogroup" aria-label="' + esc(t("paso.2")) + '" style="margin-top:' + (aviso ? "16px" : "0") + '">' + estados.map(({ h, est }) => {
        const q = HD.cotizar({ tipoId: h.id, llegada: R.llegada, salida: R.salida });
        return '<label class="option"><input type="radio" name="tipo" value="' + h.id + '"' + (R.tipoId === h.id ? " checked" : "") + (est.ok ? "" : " disabled") + ">" +
          '<span class="option__card opt-room"><span class="opt-room__img"><img src="' + HD.foto(h.fotos[0]) + '" alt="" width="132" height="99" loading="lazy"></span>' +
          '<span><span class="opt-room__name">' + esc(tx(h.nombre)) + '</span><span class="opt-room__meta" style="display:block">' + esc(tx(h.camas) + " · " + t("hab.personas", { n: h.capacidad.max }) + " · " + t("hab.m2", { n: h.metros })) + '</span><span class="opt-room__state room__avail ' + est.clase + '">' + esc(est.texto) + "</span></span>" +
          '<span class="opt-room__price"><strong class="num">' + HD.dinero(q.alojamiento) + "</strong><span>" + esc(plural(n, "res.noche", "res.noches")) + "</span></span></span></label>";
      }).join("") + '</div><p class="error" id="e-tipo" style="margin-top:10px"></p>';
  }

  /* ----- Paso 3: extras ----- */
  function paso3() {
    const n = HD.noches(R.llegada, R.salida), personas = R.adultos + R.ninos;
    return '<h3 class="panel-title">' + esc(t("res.p3.titulo")) + '</h3><div class="options">' + C.extras.map((x) => {
      if (x.modo === "trayecto") {
        const v = Number(R.extras[x.id]) || 0;
        return '<div class="extra-box" role="group" aria-labelledby="x-' + x.id + '"><div class="extra-box__head"><div><div class="opt-extra__name" id="x-' + x.id + '">' + esc(tx(x.nombre)) + '</div><div class="opt-extra__det">' + esc(tx(x.detalle)) + '</div></div><div class="opt-extra__price">' + HD.dinero(x.precio * v) + "</div></div>" +
          '<div class="segmented">' + [[0, "ext.sin"], [1, "ext.ida"], [2, "ext.idaVuelta"]].map(([val, k]) => '<label><input type="radio" name="x-' + x.id + '" value="' + val + '"' + (v === val ? " checked" : "") + ' data-extra="' + x.id + '"><span>' + esc(t(k)) + (val ? " · " + HD.dinero(x.precio * val, true) : "") + "</span></label>").join("") + "</div></div>";
      }
      const importe = x.modo === "persona_noche" ? x.precio * personas * n : x.precio;
      const det = tx(x.detalle) + (x.modo === "persona_noche" ? " " + HD.dinero(x.precio) + " × " + personas + " × " + n : "");
      return '<label class="option"><input type="checkbox" data-extra="' + x.id + '"' + (R.extras[x.id] ? " checked" : "") + '><span class="option__card opt-extra"><span class="option__check">' + I.tick + '</span><span><span class="opt-extra__name" style="display:block">' + esc(tx(x.nombre)) + '</span><span class="opt-extra__det">' + esc(det) + '</span></span><span class="opt-extra__price">+' + HD.dinero(importe) + "</span></span></label>";
    }).join("") + "</div>";
  }

  /* ----- Paso 4: datos ----- */
  function campo(id, etiqueta, tipo, valor, extra) {
    return '<div class="field' + (extra && extra.full ? " full" : "") + '"><label for="d-' + id + '">' + esc(etiqueta) + "</label>" +
      (tipo === "textarea" ? '<textarea class="textarea" id="d-' + id + '" name="' + id + '" maxlength="500" aria-describedby="h-' + id + '">' + esc(valor) + "</textarea>"
        : '<input class="input" id="d-' + id + '" name="' + id + '" type="' + tipo + '" value="' + esc(valor) + '" aria-describedby="e-' + id + '"' + (extra && extra.attrs ? " " + extra.attrs : "") + ">") +
      (extra && extra.help ? '<p class="help" id="h-' + id + '">' + esc(extra.help) + "</p>" : "") + '<p class="error" id="e-' + id + '"></p></div>';
  }
  function paso4() {
    return '<h3 class="panel-title">' + esc(t("res.p4.titulo")) + '</h3><div class="form-grid">' +
      campo("nombre", t("dat.nombre"), "text", R.cliente.nombre, { full: true, attrs: 'autocomplete="name" maxlength="120"' }) +
      campo("telefono", t("dat.telefono"), "tel", R.cliente.telefono, { attrs: 'autocomplete="tel" inputmode="tel" maxlength="24"' }) +
      campo("correo", t("dat.correo"), "email", R.cliente.correo, { attrs: 'autocomplete="email" inputmode="email" maxlength="120" autocapitalize="off" spellcheck="false"' }) +
      campo("nota", t("dat.nota"), "textarea", R.nota, { full: true, help: t("dat.notaAyuda") }) + "</div>";
  }

  /* ----- Paso 5: pago ----- */
  function paso5() {
    const q = cot(), metodos = [];
    if (C.pagos.tarjeta) metodos.push(["tarjeta", t("pago.tarjeta"), t("pago.tarjeta.det", { monto: HD.dinero(q.anticipo) })]);
    if (C.pagos.transferencia) metodos.push(["transferencia", t("pago.transferencia"), t("pago.transferencia.det", { monto: HD.dinero(q.anticipo) })]);
    if (C.pagos.pagarEnHotel) metodos.push(["hotel", t("pago.hotel"), t("pago.hotel.det")]);
    if (!metodos.some((m) => m[0] === R.metodo)) R.metodo = metodos[0][0];
    return '<h3 class="panel-title">' + esc(t("res.p5.titulo")) + '</h3><div class="options" role="radiogroup" aria-label="' + esc(t("res.p5.titulo")) + '">' + metodos.map(([id, nom, det]) =>
      '<label class="option"><input type="radio" name="metodo" value="' + id + '"' + (R.metodo === id ? " checked" : "") + '><span class="option__card opt-pay"><span class="option__radio"></span><span><span class="opt-pay__name" style="display:block">' + esc(nom) + '</span><span class="opt-pay__det">' + esc(det) + "</span></span></span></label>").join("") +
      '</div><div class="pay-panel" data-pay-panel>' + panelPago() + "</div>";
  }
  function panelPago() {
    const q = cot();
    if (R.metodo === "tarjeta") {
      return '<div class="gateway" data-gateway><div class="gateway__head"><span class="lock">' + I.candado + esc(t("pago.seguro")) + '</span><span><span class="sr-only">' + esc(t("pago.monto")) + ' </span><span class="gateway__amount num">' + HD.dinero(q.anticipo) + "</span></span></div>" +
        '<div class="gateway__body"><div class="field card-input"><label for="c-numero">' + esc(t("pago.numero")) + '</label><input class="input num" id="c-numero" name="numero" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000" maxlength="23" value="' + esc(R.tarjeta.numero) + '" aria-describedby="e-numero"><span class="brand-tag" data-marca>' + esc(Pagos.marca(R.tarjeta.numero)) + '</span><p class="error" id="e-numero"></p></div>' +
        '<div class="field"><label for="c-nombre">' + esc(t("pago.nombre")) + '</label><input class="input" id="c-nombre" name="nombreTarjeta" autocomplete="cc-name" maxlength="60" value="' + esc(R.tarjeta.nombre) + '" aria-describedby="e-nombreTarjeta"><p class="error" id="e-nombreTarjeta"></p></div>' +
        '<div class="gateway__row"><div class="field"><label for="c-vence">' + esc(t("pago.vence")) + '</label><input class="input num" id="c-vence" name="vence" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5" value="' + esc(R.tarjeta.vence) + '" aria-describedby="e-vence"><p class="error" id="e-vence"></p></div>' +
        '<div class="field"><label for="c-cvc">' + esc(t("pago.cvc")) + '</label><input class="input num" id="c-cvc" name="cvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4" value="' + esc(R.tarjeta.cvc) + '" aria-describedby="e-cvc"><p class="error" id="e-cvc"></p></div></div>' +
        '<p class="test-cards">' + esc(t("pago.prueba")) + ' <br><button type="button" data-prueba="4242424242424242">4242 4242 4242 4242</button> · <button type="button" data-prueba="4000000000000002">4000 0000 0000 0002</button></p></div></div>';
    }
    if (R.metodo === "transferencia") {
      const b = C.pagos.banco;
      const fila = (k, v, copiar) => '<div class="bank__row"><dt>' + esc(t(k)) + "</dt><dd><span>" + esc(v) + "</span>" + (copiar ? '<button class="copy-btn" type="button" data-copiar="' + esc(copiar) + '">' + esc(t("trf.copiar")) + "</button>" : "") + "</dd></div>";
      return '<h4 class="sr-only">' + esc(t("trf.datos")) + '</h4><dl class="bank">' + fila("trf.banco", b.banco) + fila("trf.titular", b.titular) + fila("trf.tipo", tx(b.tipoCuenta)) + fila("trf.cuenta", b.numeroCuenta, b.numeroCuenta) + fila("trf.monto", HD.dinero(q.anticipo), q.anticipo.toFixed(2)) + "</dl>" +
        '<p class="help" style="margin-top:10px;font-size:14px;color:var(--muted)">' + esc(tx(b.referencia)) + "</p>" +
        (R.comprobante
          ? '<div class="upload-preview">' + (R.comprobante.url.startsWith("data:image") ? '<img src="' + R.comprobante.url + '" alt="">' : "") + '<div style="flex:1;min-width:0"><div class="name">' + esc(R.comprobante.nombre) + '</div></div><label class="btn btn--ghost btn--sm" for="f-comp">' + esc(t("trf.cambiar")) + '</label><input id="f-comp" type="file" accept="image/*,application/pdf" class="sr-only" data-archivo></div>'
          : '<label class="upload" data-drop><input id="f-comp" type="file" accept="image/*,application/pdf" data-archivo aria-describedby="e-comp">' + I.subir + "<strong>" + esc(t("trf.subir")) + "</strong><span>" + esc(t("trf.subirAyuda")) + "</span></label>") +
        '<p class="error" id="e-comp" style="margin-top:8px"></p>';
    }
    return '<div class="alert alert--info">' + esc(t("hot.det", { monto: HD.dinero(q.total) })) + "</div>";
  }

  /* ----- Paso 6: confirmación ----- */
  function paso6() {
    const r = R.reserva, h = HD.tipo(r.tipoId);
    const msg = r.estado === "confirmada" ? t("conf.confirmada") : r.estado === "pendiente_verificar" ? t("conf.verificar") : t("conf.pendiente");
    return '<div class="confirm"><div class="confirm__head"><div class="state-icon state-icon--ok">' + I.ok + '</div><h3 class="panel-title" style="margin:0">' + esc(t("res.p6.titulo")) + "</h3></div>" +
      '<div class="confirm__code"><span>' + esc(t("conf.codigo")) + '</span><strong data-codigo>' + esc(r.codigo) + '</strong><span class="badge st-' + r.estado + '" style="justify-self:start">' + esc(tx(HD.ESTADOS[r.estado])) + "</span></div>" +
      "<p>" + esc(msg) + "</p>" +
      '<div class="confirm__actions"><a class="btn" href="' + HD.linkWhatsApp(HD.mensajeReserva(r)) + '" target="_blank" rel="noopener">' + esc(t("conf.whatsapp")) + '</a><button class="btn btn--ghost" type="button" data-ics>' + esc(t("conf.calendario")) + "</button></div>" +
      '<dl class="confirm__details">' +
      [[t("paso.2"), tx(h.nombre)], [t("dat.nombre"), r.cliente.nombre], [t("buscar.llegada"), HD.fmtFecha(r.llegada, { weekday: "long", day: "numeric", month: "long" }) + " · " + HD.fmtHora(C.politicas.checkIn)], [t("buscar.salida"), HD.fmtFecha(r.salida, { weekday: "long", day: "numeric", month: "long" }) + " · " + HD.fmtHora(C.politicas.checkOut)], [t("res.total"), HD.dinero(r.total)], [t("res.saldo"), HD.dinero(HD.saldo(r))]]
        .map(([k, v]) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>" +
      '<section aria-label="' + esc(t("conf.correo")) + '"><h4 style="font-family:var(--font-display);font-weight:400;font-size:21px;margin-bottom:6px">' + esc(t("conf.correo")) + '</h4><p class="email__note" style="margin-bottom:12px">' + esc(t("conf.correoNota")) + "</p>" + correoHtml(r) + "</section>" +
      '<button class="btn btn--ghost" type="button" data-nueva style="justify-self:start">' + esc(t("conf.nueva")) + "</button></div>";
  }
  function correoHtml(r) {
    const h = HD.tipo(r.tipoId), q = HD.cotizar(r);
    const filas = [[t("conf.codigo"), r.codigo], [t("paso.2"), tx(h.nombre)], [t("buscar.llegada"), HD.fmtFecha(r.llegada) + ", " + HD.fmtHora(C.politicas.checkIn)], [t("buscar.salida"), HD.fmtFecha(r.salida) + ", " + HD.fmtHora(C.politicas.checkOut)],
      [HD.idioma === "en" ? "Guests" : "Huéspedes", textoHuespedes(r.adultos, r.ninos)], [t("res.alojamiento"), HD.dinero(q.alojamiento)]]
      .concat(q.extras.map((x) => [tx(x.nombre), HD.dinero(x.importe)]))
      .concat([[t("res.total"), HD.dinero(r.total)], [HD.idioma === "en" ? "Paid" : "Pagado", HD.dinero(HD.pagado(r))], [t("res.saldo"), HD.dinero(HD.saldo(r))], [t("conf.estado"), tx(HD.ESTADOS[r.estado])]]);
    return '<div class="email"><div class="email__meta"><div><span>' + (HD.idioma === "en" ? "From: " : "De: ") + "</span><b>" + esc(C.nombre + " <" + C.contacto.correo + ">") + "</b></div><div><span>" + (HD.idioma === "en" ? "To: " : "Para: ") + "</span><b>" + esc(r.cliente.correo) + "</b></div><div><span>" + (HD.idioma === "en" ? "Subject: " : "Asunto: ") + "</span><b>" + esc(t("mail.asunto", { codigo: r.codigo, hotel: C.nombre })) + "</b></div></div>" +
      '<div class="email__body"><h4>' + esc(t("mail.hola", { nombre: r.cliente.nombre.split(" ")[0] })) + "</h4><p>" + esc(t("mail.gracias")) + '</p><table class="email__table"><tbody>' + filas.map(([k, v]) => "<tr><td>" + esc(k) + "</td><td>" + esc(v) + "</td></tr>").join("") + "</tbody></table>" +
      "<p>" + esc(tx(C.politicas.lista[1].texto)) + "</p><p>" + esc(t("mail.pie")) + '</p><p style="color:#666;font-size:13px">' + esc(C.nombre + " · " + tx(C.contacto.direccion)) + "</p></div></div>";
  }

  /* ---------- Resumen de precio ---------- */
  let ultimoTotal = null;
  function pintarResumen() {
    const q = cot(), h = R.tipoId ? HD.tipo(R.tipoId) : null, hay = R.llegada && R.salida && R.salida > R.llegada;
    let html = '<h3 id="sum-titulo">' + esc(t("res.resumen")) + "</h3>";
    html += h ? '<div class="sum-room"><img src="' + HD.foto(h.fotos[0]) + '" alt="" width="72" height="54"><div><strong>' + esc(tx(h.nombre)) + "</strong><span>" + esc(textoHuespedes(R.adultos, R.ninos)) + "</span></div></div>"
      : '<p class="sum-empty">' + esc(t("res.sinHab")) + " · " + esc(textoHuespedes(R.adultos, R.ninos)) + "</p>";
    if (hay) html += '<div class="sum-dates"><div><span>' + esc(t("buscar.llegada")) + "</span><strong>" + esc(HD.fmtCorta(R.llegada)) + "</strong><span>" + esc(HD.fmtHora(C.politicas.checkIn)) + "</span></div><div><span>" + esc(t("buscar.salida")) + "</span><strong>" + esc(HD.fmtCorta(R.salida)) + "</strong><span>" + esc(HD.fmtHora(C.politicas.checkOut)) + "</span></div></div>";
    if (q.noches) {
      html += '<dl class="sum-lines">' + q.lineas.map((l) => "<div><dt>" + esc(plural(l.noches, "res.noche", "res.noches")) + " × " + HD.dinero(l.precio) + (l.temporada ? '<br><small>' + esc(l.temporada) + "</small>" : "") + '</dt><dd>' + HD.dinero(l.precio * l.noches) + "</dd></div>").join("") +
        q.extras.map((x) => "<div><dt>" + esc(tx(x.nombre)) + (x.modo === "trayecto" ? " × " + x.cantidad : "") + "</dt><dd>" + HD.dinero(x.importe) + "</dd></div>").join("") + "</dl>" +
        '<div class="sum-total"><div class="row"><span>' + esc(t("res.total")) + '</span><span class="big" data-sum-total>' + HD.dinero(q.total) + "</span></div>" +
        (R.metodo === "hotel" && R.paso >= 5 ? '<div class="row accent"><span>' + esc(t("res.pagadoHoy")) + '</span><span class="num">' + HD.dinero(0) + "</span></div>"
          : '<div class="row accent"><span>' + esc(t("res.anticipo", { p: C.porcentajeAnticipo })) + '</span><span class="num">' + HD.dinero(q.anticipo) + '</span></div><div class="row"><span>' + esc(t("res.saldo")) + '</span><span class="num">' + HD.dinero(q.saldo) + "</span></div>") +
        "</div>" + (C.impuestosIncluidos ? '<p class="sum-note">' + esc(t("res.impuestos")) + "</p>" : "");
    } else html += '<p class="sum-empty">' + esc(t("res.sinFechas")) + "</p>";
    $("[data-resumen]").innerHTML = html;
    const tm = $("[data-total-movil]");
    tm.textContent = q.total ? HD.dinero(q.total) : "—";
    if (ultimoTotal !== null && ultimoTotal !== q.total) { tm.classList.remove("value-flash"); void tm.offsetWidth; tm.classList.add("value-flash"); const st = $("[data-sum-total]"); if (st) st.classList.add("value-flash"); }
    ultimoTotal = q.total;
  }

  /* ---------- Eventos dentro de cada paso ---------- */
  function enlazarPaso() {
    if (R.paso === 1) {
      const ll = $("#r-llegada"), sa = $("#r-salida");
      ll.addEventListener("change", () => {
        R.llegada = ll.value; R.tocado = true;
        if (HD.esFecha(R.llegada)) { sa.min = HD.sumarDias(R.llegada, 1); if (!R.salida || R.salida <= R.llegada) { R.salida = HD.sumarDias(R.llegada, 2); sa.value = R.salida; } }
        pintarResumen();
      });
      sa.addEventListener("change", () => { R.salida = sa.value; R.tocado = true; pintarResumen(); });
      $$("[data-stepper]", panel).forEach((s) => s.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        const k = s.dataset.stepper, max = k === "adultos" ? maxAdultos : maxNinos, min = k === "adultos" ? 1 : 0;
        R[k] = Math.max(min, Math.min(max, R[k] + (b.hasAttribute("data-mas") ? 1 : -1)));
        R.tocado = true;
        $("output", s).textContent = R[k];
        $("[data-menos]", s).disabled = R[k] <= min; $("[data-mas]", s).disabled = R[k] >= max;
        if (document.activeElement && document.activeElement.disabled) (b.hasAttribute("data-mas") ? $("[data-menos]", s) : $("[data-mas]", s)).focus();
        $("#e-huespedes").textContent = R.adultos + R.ninos > maxPersonas ? t("hab.nocabe", { n: maxPersonas }) : "";
        pintarResumen();
      }));
    }
    if (R.paso === 2) {
      $$('input[name="tipo"]', panel).forEach((i) => i.addEventListener("change", () => { R.tipoId = i.value; $("#e-tipo").textContent = ""; pintarResumen(); }));
      $$("[data-fechas]", panel).forEach((b) => b.addEventListener("click", () => { const [a, s] = b.dataset.fechas.split("|"); R.llegada = a; R.salida = s; pintarPaso("back"); }));
    }
    if (R.paso === 3) {
      $$("[data-extra]", panel).forEach((i) => i.addEventListener("change", () => {
        const x = C.extras.find((e) => e.id === i.dataset.extra);
        R.extras[x.id] = x.modo === "trayecto" ? Number(i.value) : i.checked;
        if (x.modo === "trayecto") { const box = i.closest(".extra-box"); $(".opt-extra__price", box).textContent = HD.dinero(x.precio * R.extras[x.id]); }
        pintarResumen();
      }));
    }
    if (R.paso === 4) {
      ["nombre", "telefono", "correo"].forEach((k) => $("#d-" + k).addEventListener("input", (e) => { R.cliente[k] = e.target.value; R.tocado = true; limpiarError(e.target); }));
      $("#d-nota").addEventListener("input", (e) => { R.nota = e.target.value; });
    }
    if (R.paso === 5) enlazarPago();
    if (R.paso === 6) {
      $("[data-ics]", panel).addEventListener("click", () => HD.descargar(R.reserva.codigo + ".ics", HD.ics(R.reserva), "text/calendar;charset=utf-8"));
      $("[data-nueva]", panel).addEventListener("click", () => { R = nuevaReserva(); busqueda = null; abrirReserva({}); });
    }
  }
  function enlazarPago() {
    $$('input[name="metodo"]', panel).forEach((i) => i.addEventListener("change", () => {
      R.metodo = i.value;
      $("[data-pay-panel]").innerHTML = panelPago();
      enlazarPanelPago();
      pintarResumen();
      $("[data-siguiente]").textContent = R.metodo === "tarjeta" ? t("res.pagar", { monto: HD.dinero(cot().anticipo) }) : t("res.confirmar");
    }));
    enlazarPanelPago();
  }
  function enlazarPanelPago() {
    const pp = $("[data-pay-panel]");
    if (R.metodo === "tarjeta") {
      const num = $("#c-numero", pp), ven = $("#c-vence", pp), cvc = $("#c-cvc", pp), nom = $("#c-nombre", pp);
      num.addEventListener("input", () => {
        const d = num.value.replace(/\D/g, "").slice(0, 19);
        num.value = d.replace(/(.{4})/g, "$1 ").trim(); R.tarjeta.numero = num.value;
        $("[data-marca]", pp).textContent = Pagos.marca(d); limpiarError(num);
      });
      ven.addEventListener("input", (e) => {
        let d = ven.value.replace(/\D/g, "").slice(0, 4);
        if (d.length === 1 && +d > 1) d = "0" + d;
        ven.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d.length === 2 && e.inputType !== "deleteContentBackward" ? d + "/" : d;
        R.tarjeta.vence = ven.value; limpiarError(ven);
      });
      cvc.addEventListener("input", () => { cvc.value = cvc.value.replace(/\D/g, "").slice(0, 4); R.tarjeta.cvc = cvc.value; limpiarError(cvc); });
      nom.addEventListener("input", () => { R.tarjeta.nombre = nom.value; limpiarError(nom); });
      $$("[data-prueba]", pp).forEach((b) => b.addEventListener("click", () => {
        num.value = b.dataset.prueba.replace(/(.{4})/g, "$1 ").trim(); R.tarjeta.numero = num.value;
        const f = new Date(); f.setFullYear(f.getFullYear() + 2);
        ven.value = String(f.getMonth() + 1).padStart(2, "0") + "/" + String(f.getFullYear()).slice(2); R.tarjeta.vence = ven.value;
        cvc.value = "123"; R.tarjeta.cvc = "123";
        if (!nom.value) { nom.value = R.cliente.nombre; R.tarjeta.nombre = nom.value; }
        $("[data-marca]", pp).textContent = Pagos.marca(b.dataset.prueba);
        $$(".error", pp).forEach((e) => (e.textContent = "")); $$("[aria-invalid]", pp).forEach((e) => e.removeAttribute("aria-invalid"));
      }));
    }
    if (R.metodo === "transferencia") {
      $$("[data-copiar]", pp).forEach((b) => b.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(b.dataset.copiar); } catch (e) {}
        b.textContent = t("trf.copiado"); b.classList.add("is-done");
        setTimeout(() => { b.textContent = t("trf.copiar"); b.classList.remove("is-done"); }, 1600);
      }));
      const input = $("[data-archivo]", pp), drop = $("[data-drop]", pp);
      const tomar = async (archivo) => {
        if (!archivo) return;
        try {
          const url = await Datos.subirArchivo(archivo);
          R.comprobante = { url, nombre: archivo.name, tipo: archivo.type };
          pp.innerHTML = panelPago(); enlazarPanelPago();
        } catch (err) { $("#e-comp").textContent = err.message; }
      };
      input.addEventListener("change", () => tomar(input.files[0]));
      if (drop) {
        ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-drag"); }));
        ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("is-drag"); }));
        drop.addEventListener("drop", (e) => tomar(e.dataTransfer.files[0]));
      }
    }
  }

  /* ---------- Validación ---------- */
  function ponerError(id, campoEl, msg) {
    const e = $("#e-" + id); if (e) e.textContent = msg;
    if (campoEl) campoEl.setAttribute("aria-invalid", "true");
  }
  function limpiarError(el) {
    el.removeAttribute("aria-invalid");
    const id = (el.getAttribute("aria-describedby") || "").split(" ").find((x) => x.startsWith("e-"));
    if (id) $("#" + id).textContent = "";
  }
  function enfocarPrimerError() {
    const el = $('[aria-invalid="true"]', panel) || $(".error:not(:empty)", panel);
    if (el) { el.focus && el.focus(); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  let procesando = false;
  async function siguiente() {
    if (procesando) return;
    if (R.paso === 6) return cerrarReserva(false);
    if (R.paso === 1) {
      const err = validarFechas(R.llegada, R.salida);
      if (err) {
        const enLlegada = !HD.esFecha(R.llegada) || R.llegada < HD.hoy() || err === t("res.err.lejos", { n: C.politicas.diasMaximosAntelacion });
        ponerError(enLlegada ? "llegada" : "salida", $(enLlegada ? "#r-llegada" : "#r-salida"), err);
        return enfocarPrimerError();
      }
      await cargarDatos();
      return irA(2);
    }
    if (R.paso === 2) {
      if (!R.tipoId) { $("#e-tipo").textContent = t("res.err.habitacion"); return enfocarPrimerError(); }
      return irA(3);
    }
    if (R.paso === 3) return irA(4);
    if (R.paso === 4) {
      let mal = false;
      if (R.cliente.nombre.trim().length < 3 || !/\s/.test(R.cliente.nombre.trim())) { ponerError("nombre", $("#d-nombre"), t("dat.err.nombre")); mal = true; }
      if (!HD.telefonoValido(R.cliente.telefono)) { ponerError("telefono", $("#d-telefono"), t("dat.err.telefono")); mal = true; }
      if (!HD.correoValido(R.cliente.correo)) { ponerError("correo", $("#d-correo"), t("dat.err.correo")); mal = true; }
      if (mal) return enfocarPrimerError();
      R.cliente.nombre = R.cliente.nombre.trim().replace(/\s+/g, " "); R.cliente.correo = R.cliente.correo.trim();
      if (!R.tarjeta.nombre) R.tarjeta.nombre = R.cliente.nombre;
      return irA(5);
    }
    if (R.paso === 5) return finalizar();
  }

  async function finalizar() {
    const q = cot();
    if (R.metodo === "tarjeta") {
      const tj = { numero: R.tarjeta.numero, nombre: R.tarjeta.nombre, vence: R.tarjeta.vence, cvc: R.tarjeta.cvc };
      const errs = Pagos.validarTarjeta(tj, t);
      const mapa = { numero: "#c-numero", nombre: "#c-nombre", vence: "#c-vence", cvc: "#c-cvc" };
      Object.keys(errs).forEach((k) => ponerError(k === "nombre" ? "nombreTarjeta" : k, $(mapa[k]), errs[k]));
      if (Object.keys(errs).length) return enfocarPrimerError();
    }
    if (R.metodo === "transferencia" && !R.comprobante) {
      $("#e-comp").textContent = t("trf.err");
      const up = $("[data-drop]"); if (up) up.setAttribute("aria-invalid", "true");
      return enfocarPrimerError();
    }
    // Revisión final de disponibilidad: otra persona pudo reservar mientras tanto.
    await cargarDatos();
    let libres = HD.unidadesLibres(R.tipoId, R.llegada, R.salida, RESERVAS, BLOQUEOS);
    if (!libres.length) { aviso(t("res.err.ocupada"), true); return irA(2); }

    procesando = true; bloquearPie(true);
    let pago = null;
    // Producción con Wompi: primero se guarda la reserva "pendiente de pago" y luego
    // el huésped paga en la página de Wompi; el webhook la confirma.
    const pasarelaReal = R.metodo === "tarjeta" && window.Pagos.esReal();
    if (R.metodo === "tarjeta" && !pasarelaReal) {
      const gw = $("[data-gateway]");
      gw.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      const capa = document.createElement("div");
      capa.className = "gateway__state"; capa.setAttribute("role", "status");
      capa.innerHTML = '<div class="spinner"></div><strong>' + esc(t("pago.procesando")) + "</strong><p>" + esc(t("pago.noCierres")) + "</p>";
      gw.appendChild(capa);
      const borrador = { codigo: "", cliente: R.cliente };
      const res = await pagarConPasarela({ reserva: borrador, monto: q.anticipo, tarjeta: R.tarjeta });
      if (!res.aprobado) {
        capa.innerHTML = '<div class="state-icon state-icon--bad">' + I.mal + "</div><strong>" + esc(t("pago.rechazado")) + "</strong><p>" + esc(t("pago.rechazado.det")) + '</p><button class="btn btn--ghost" type="button" data-reintentar>' + esc(t("pago.reintentar")) + "</button>";
        procesando = false; bloquearPie(false);
        $("[data-siguiente]").disabled = true;
        const b = $("[data-reintentar]", capa); b.focus();
        b.addEventListener("click", () => { capa.remove(); $("[data-siguiente]").disabled = false; R.tarjeta.numero = ""; const n = $("#c-numero"); n.value = ""; n.focus(); });
        return;
      }
      capa.innerHTML = '<div class="state-icon state-icon--ok">' + I.ok + "</div><strong>" + esc(t("pago.aprobado")) + "</strong>";
      pago = res;
      await new Promise((ok) => setTimeout(ok, 900));
      // Otra revisión tras el cobro (en producción lo garantiza la base de datos).
      await cargarDatos();
      libres = HD.unidadesLibres(R.tipoId, R.llegada, R.salida, RESERVAS, BLOQUEOS);
    } else {
      panel.insertAdjacentHTML("beforeend", '<p class="sum-note" role="status" style="margin-top:12px">' + esc(t("res.guardando")) + "</p>");
    }

    try {
      if (!libres.length) throw new Error(t("res.err.ocupada"));
      const cliente = await HD.guardarCliente(R.cliente);
      const ahora = new Date().toISOString();
      const reserva = {
        codigo: HD.nuevoCodigo(RESERVAS), tipoId: R.tipoId, unidad: libres[0], llegada: R.llegada, salida: R.salida,
        adultos: R.adultos, ninos: R.ninos, extras: Object.assign({}, R.extras), total: q.total, anticipo: q.anticipo,
        estado: pasarelaReal ? "pendiente_pago" : R.metodo === "tarjeta" ? "confirmada" : R.metodo === "transferencia" ? "pendiente_verificar" : "pendiente_pago",
        metodo: R.metodo, origen: "web", clienteId: cliente.id, cliente: Object.assign({}, R.cliente), nota: R.nota.trim(),
        comprobante: R.metodo === "transferencia" ? R.comprobante.url : null,
        pagos: pago ? [{ id: "p-" + Date.now(), monto: q.anticipo, metodo: "tarjeta", fecha: HD.hoy(), nota: "Anticipo en línea · " + pago.referencia + " · ****" + pago.ultimos }] : [],
        historial: [{ fecha: ahora, texto: "Reserva creada en el sitio web" + (pago ? " · anticipo pagado con tarjeta" : "") }],
        idioma: HD.idioma
      };
      R.reserva = await Datos.crear("reservas", reserva);
      if (pasarelaReal) {   // redirige a Wompi; si no se pudo iniciar, avisa
        const res = await pagarConPasarela({ reserva: R.reserva, monto: q.anticipo });
        if (!res.aprobado) throw new Error(res.mensaje);
        return;
      }
      R.paso = 6;
      procesando = false; bloquearPie(false);
      pintarPaso(true);
      cargarDatos().then(() => { if (busqueda) pintarHabitaciones(); });
    } catch (err) {
      procesando = false; bloquearPie(false);
      aviso(err.message || String(err), true);
      if (String(err.message).includes(t("res.err.ocupada"))) irA(2);
    }
  }
  function bloquearPie(b) {
    $("[data-siguiente]").disabled = b; $("[data-atras]").disabled = b;
    $("[data-cerrar-reserva]").disabled = b;
    $$("input, button, select, textarea", panel).forEach((el) => { if (b) { el.dataset.antes = el.disabled ? "1" : ""; el.disabled = true; } else if (el.dataset.antes !== undefined) { el.disabled = el.dataset.antes === "1"; delete el.dataset.antes; } });
  }

  /* ---------- Frase que se ilumina al leer (momento del kit) ---------- */
  let momentos = null;
  function montarFrase() {
    const sec = $("#frase");
    if (!momentos) {   // primera vez: el cargador monta todos los [data-moment] de la página
      momentos = import(new URL("assets/moments/moments.js", document.baseURI).href).catch(() => null);
      return;
    }
    momentos.then((m) => {   // al cambiar de idioma: desmontar y volver a partir la frase nueva
      if (!m) return;
      if (sec.__moment && sec.__moment.destroy) sec.__moment.destroy();
      delete sec.__momentP; delete sec.dataset.momentMounted;
      m.mount(sec);
    });
  }

  /* ---------- Reiniciar demo ---------- */
  async function reiniciar() {
    if (!confirm(t("pie.confirmarReinicio"))) return;
    await HD.reiniciarDemo();
    await cargarDatos();
    busqueda = null;
    pintarHabitaciones();
    aviso(t("pie.reiniciado"));
  }

  /* ---------- Sincronía con el panel abierto en otra pestaña ---------- */
  window.addEventListener("storage", async (e) => {
    if (!e.key || !e.key.startsWith("hotel-demo:")) return;
    await cargarDatos();
    pintarTextos(); pintarHabitaciones();
  });

  function pintarTodo() { pintarTextos(); pintarHabitaciones(); prepararBuscador(); medirCabecera(); }

  /* ---------- Inicio ---------- */
  (async function iniciar() {
    try { await HD.asegurarDatos(); } catch (e) { console.warn(e); }
    await cargarDatos();
    pintarTodo();
    alHacerScroll();
    if (document.fonts) document.fonts.ready.then(medirCabecera);
    // Vuelta desde Wompi (producción): index.html?pago=wompi&codigo=HD-XXXXX
    const vuelta = new URLSearchParams(location.search);
    if (vuelta.get("pago") === "wompi") {
      aviso(t("pago.vuelta", { codigo: vuelta.get("codigo") || "" }));
      history.replaceState(null, "", location.pathname);
    }
  })();
})();
