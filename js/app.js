(() => {
  "use strict";

  const WA = "50360264306";
  const MENU = window.MENU || [];
  const T = window.I18N;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const money = (n) => fmt.format(n);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } }
  };

  /* ---------- Estado ---------- */
  const ITEMS = {};
  MENU.forEach((c) => (c.items || []).forEach((it) => { ITEMS[it.id] = { ...it, cat: c.id }; }));

  let lang = store.get("romeros.lang", null) || ((navigator.language || "es").toLowerCase().startsWith("es") ? "es" : (navigator.language ? "en" : "es"));
  if (!T[lang]) lang = "es";
  let cart = store.get("romeros.cart", {});
  Object.keys(cart).forEach((id) => { if (!ITEMS[id] || !(cart[id] > 0)) delete cart[id]; });

  const t = (k) => (T[lang] && T[lang][k]) || T.es[k] || k;
  const itemName = (it, l = lang) => (it[l] || it.es)[0];
  const itemDesc = (it, l = lang) => (it[l] || it.es)[1];

  /* ---------- Idioma ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $("#langBtn").setAttribute("aria-label", t("a.lang"));
    $("#langBtn").dataset.lang = lang;
    $("#cartBtnTop").setAttribute("aria-label", t("a.cart"));
    $("#fab").setAttribute("aria-label", t("a.wa"));
    $(".brand").setAttribute("aria-label", t("a.home"));
    $$("[data-close].iconbtn").forEach((b) => b.setAttribute("aria-label", t("a.close")));
    $('[data-step="1"]', $("#bookForm")).setAttribute("aria-label", t("a.pmore"));
    $('[data-step="-1"]', $("#bookForm")).setAttribute("aria-label", t("a.pless"));
    $("#cats").setAttribute("aria-label", t("a.cats"));
    const rib = t("ribbon");
    if (Array.isArray(rib)) {
      const group = `<span class="ribbon__g">${rib.map((w) => `<span>${esc(w)}</span><svg class="ribbon__bean"><use href="#i-bean"/></svg>`).join("")}</span>`;
      $("#ribbon").innerHTML = group + group;
    }
    renderMenu();
    renderCart();
  }

  $("#langBtn").addEventListener("click", () => {
    lang = lang === "es" ? "en" : "es";
    store.set("romeros.lang", lang);
    applyLang();
  });

  /* ---------- Íconos de categoría (trazo, estilo del logo) ---------- */
  const CAT_ICONS = {
    desayunos: '<path d="M11 30a13 13 0 0 1 26 0"/><path d="M24 9v4M11.5 14.5l2.8 2.8M36.5 14.5l-2.8 2.8M5 30h38"/><path d="M7 37c8-4 15-4 21 0s11 4 13 2"/>',
    almuerzos: '<circle cx="25" cy="26" r="11"/><circle cx="25" cy="26" r="6.5"/><path d="M7 10v9a3 3 0 0 0 3 3v16M10 10v8M13 10v9a3 3 0 0 1-3 3"/><path d="M42 10c-3 2-4 7-4 12h4v16"/>',
    cenas: '<path d="M30 8a13 13 0 1 0 10 21A11 11 0 0 1 30 8z"/><path d="M13 10l1.2 2.6 2.8 1.2-2.8 1.2L13 18l-1.2-3L9 13.8l2.8-1.2z"/><path d="M5 41c8-4 13-4 19 0s13 4 19 0"/>',
    antojitos: '<ellipse cx="24" cy="29" rx="18" ry="6"/><path d="M6 29v3c0 3.3 8 6 18 6s18-2.7 18-6v-3"/><ellipse cx="24" cy="26" rx="9" ry="3"/><g class="steam"><path d="M18 17c0-2.5 2.5-2.5 2.5-5"/><path d="M24 18c0-2.5 2.5-2.5 2.5-5"/><path d="M30 17c0-2.5 2.5-2.5 2.5-5"/></g>',
    calientes: '<path d="M10 21h24v7a12 12 0 0 1-24 0z"/><path d="M34 23h3a4 4 0 0 1 0 8h-4"/><path d="M8 42h28"/><g class="steam"><path d="M16 16c0-3 3-3 3-6"/><path d="M22 16c0-3 3-3 3-6"/><path d="M28 16c0-3 3-3 3-6"/></g>',
    frias: '<path d="M12 12h24l-3 30H15z"/><path d="M13.6 21h20.8"/><rect x="17.5" y="25" width="6" height="6" rx="1" transform="rotate(-10 20.5 28)"/><rect x="25" y="29" width="5" height="5" rx="1" transform="rotate(12 27.5 31.5)"/><path d="M27 12l6-8h6"/>'
  };
  const catIcon = (id) => CAT_ICONS[id]
    ? `<svg viewBox="0 0 48 48" class="cat__svg">${CAT_ICONS[id]}</svg>`
    : `<svg class="cat__svg cat__svg--bean"><use href="#i-bean"/></svg>`;

  /* ---------- Entradas al hacer scroll (una sola vez) ---------- */
  const reveal = (() => {
    let io = null;
    const show = (el) => el.classList.add("is-in");
    function scan(root = document, instant = false) {
      const els = $$("[data-reveal]:not(.is-in)", root);
      if (instant || !("IntersectionObserver" in window)) { els.forEach(show); return; }
      if (!io) io = new IntersectionObserver((en) => en.forEach((x) => {
        if (x.isIntersecting) { show(x.target); io.unobserve(x.target); }
      }), { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
      els.forEach((el) => io.observe(el));
    }
    return { scan };
  })();
  let menuRendered = false;

  /* Las animaciones en bucle solo corren mientras se ven (ahorra cuadros y batería) */
  const live = (() => {
    const io = "IntersectionObserver" in window
      ? new IntersectionObserver((en) => en.forEach((x) => x.target.classList.toggle("is-live", x.isIntersecting)))
      : null;
    return (root = document) => $$(".hero__art, .ribbon, .cat__ic, .feat__ic, .route", root).forEach((el) => io ? io.observe(el) : el.classList.add("is-live"));
  })();

  /* ---------- Menú ---------- */
  const imgSet = (p) =>
    `<img onerror="this.closest('figure').remove()" src="assets/img/${p.src}-500.webp" srcset="assets/img/${p.src}-500.webp 500w, assets/img/${p.src}-960.webp 960w" sizes="(max-width: 639px) 70vw, (max-width: 899px) 60vw, 800px" width="${p.w}" height="${p.h}" alt="${esc(p[lang] || p.es)}" loading="lazy" decoding="async">`;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function controlHTML(id) {
    const q = cart[id] || 0;
    if (!q) {
      return `<button class="add" type="button" data-add="${id}"><svg aria-hidden="true"><use href="#i-plus"/></svg><span>${t("menu.add")}</span></button>`;
    }
    return `<div class="stepper" role="group" aria-label="${esc(itemName(ITEMS[id]))}">
      <button type="button" class="stepper__b" data-dec="${id}" aria-label="${t(q === 1 ? "a.remove" : "a.less")}"><svg aria-hidden="true"><use href="#i-minus"/></svg></button>
      <output class="stepper__n" aria-live="polite">${q}</output>
      <button type="button" class="stepper__b" data-inc="${id}" aria-label="${t("a.more")}"><svg aria-hidden="true"><use href="#i-plus"/></svg></button>
    </div>`;
  }

  function renderMenu() {
    const track = $("#catsTrack");
    const body = $("#menuBody");
    track.innerHTML = MENU.map((c, i) =>
      `<a class="chip${i === 0 ? " is-on" : ""}" href="#cat-${c.id}" data-cat="${c.id}" title="${esc(c[lang] || c.es)}"><span>${esc(c[lang] || c.es)}</span></a>`
    ).join("");

    body.innerHTML = MENU.map((c) => {
      const items = c.items || [];
      const photos = (c.photos || []).slice(0, 2);
      return `<section class="cat" id="cat-${c.id}" aria-labelledby="h-${c.id}">
        <div class="cat__head" data-reveal>
          <span class="cat__ic" aria-hidden="true">${catIcon(c.id)}</span>
          <div class="cat__title">
            <h3 id="h-${c.id}">${esc(c[lang] || c.es)}</h3>
            ${items.length ? `<p class="cat__count">${items.length} ${t(items.length === 1 ? "menu.count1" : "menu.countN")}</p>` : ""}
          </div>
          <svg class="cat__rows" aria-hidden="true" preserveAspectRatio="none"><use href="#rows"/></svg>
        </div>
        ${photos.length ? `<div class="cat__photos cat__photos--${photos.length}">${photos.map((p, i) => `<figure class="ph" data-reveal="photo" style="--d:${i * 120}ms">${imgSet(p)}</figure>`).join("")}</div>` : ""}
        ${items.length ? `<ul class="dishes">${items.map((it) => `
          <li class="dish" data-id="${it.id}">
            <div class="dish__txt">
              <p class="dish__name">${esc(itemName(it))}</p>
              ${itemDesc(it) ? `<p class="dish__desc">${esc(itemDesc(it))}</p>` : ""}
            </div>
            <div class="dish__side">
              <p class="dish__price">${money(it.price)}</p>
              <div class="dish__ctl">${controlHTML(it.id)}</div>
            </div>
          </li>`).join("")}</ul>`
          : `<p class="cat__empty">${t("menu.empty")}</p>`}
      </section>`;
    }).join("") || `<p class="cat__empty">${t("menu.none")}</p>`;
    $("#cats").hidden = MENU.length === 0;

    observeCats();
    reveal.scan(body, menuRendered);
    live(body);
    menuRendered = true;
    parallax.refresh();
  }

  function refreshControl(id) {
    const li = $(`.dish[data-id="${id}"] .dish__ctl`);
    if (!li) return;
    const hadFocus = li.contains(document.activeElement);
    const which = hadFocus && document.activeElement.dataset.inc ? "inc" : hadFocus && document.activeElement.dataset.dec ? "dec" : null;
    li.innerHTML = controlHTML(id);
    if (hadFocus) {
      const target = $(`[data-${which || "inc"}]`, li) || $("[data-add]", li) || $("[data-inc]", li);
      target && target.focus({ preventScroll: true });
    }
  }

  function setQty(id, q) {
    if (!ITEMS[id]) return;
    if (q > 99) { toast(t("toast.max")); q = 99; }
    if (q <= 0) delete cart[id]; else cart[id] = q;
    store.set("romeros.cart", cart);
    refreshControl(id);
    renderCart();
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-add],[data-inc],[data-dec]");
    if (!a) return;
    const id = a.dataset.add || a.dataset.inc || a.dataset.dec;
    const q = cart[id] || 0;
    setQty(id, a.dataset.dec ? q - 1 : q + 1);
    if (a.dataset.add) bump();
  });

  /* Categorías: resaltar la visible, sin mover la página */
  let catIO;
  function observeCats() {
    if (catIO) catIO.disconnect();
    const chips = $$(".chip");
    const track = $("#catsTrack");
    const setOn = (id) => {
      chips.forEach((c) => {
        const on = c.dataset.cat === id;
        c.classList.toggle("is-on", on);
        if (on) {
          c.setAttribute("aria-current", "true");
          const left = c.offsetLeft - (track.clientWidth - c.offsetWidth) / 2;
          track.scrollTo({ left, behavior: reduceMQ.matches ? "auto" : "smooth" });
        } else c.removeAttribute("aria-current");
      });
    };
    catIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setOn(en.target.id.replace("cat-", "")); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    $$(".cat").forEach((s) => catIO.observe(s));
  }

  /* ---------- Carrito ---------- */
  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const total = () => Object.entries(cart).reduce((s, [id, q]) => s + ITEMS[id].price * q, 0);

  function renderCart() {
    const n = count();
    const sum = total();
    const top = $("#cartCountTop");
    top.hidden = n === 0;
    top.textContent = n > 99 ? "99+" : n;
    $("#dockN").textContent = n > 99 ? "99+" : n;
    $("#dockTotal").textContent = money(sum);
    $("#cartTotal").textContent = money(sum);
    const dock = $("#dockCart");
    if (n > 0 && dock.hidden) { dock.hidden = false; requestAnimationFrame(() => dock.classList.add("is-in")); }
    if (n === 0) { dock.classList.remove("is-in"); dock.hidden = true; }
    document.body.classList.toggle("has-cart", n > 0);

    const list = $("#cartList");
    list.innerHTML = Object.entries(cart).map(([id, q]) => {
      const it = ITEMS[id];
      return `<li class="line">
        <div class="line__txt"><p class="line__name">${esc(itemName(it))}</p><p class="line__unit">${money(it.price)} c/u</p></div>
        <div class="line__side">
          <div class="stepper stepper--sm" role="group" aria-label="${esc(itemName(it))}">
            <button type="button" class="stepper__b" data-dec="${id}" aria-label="${t(q === 1 ? "a.remove" : "a.less")}"><svg aria-hidden="true"><use href="#i-minus"/></svg></button>
            <output class="stepper__n">${q}</output>
            <button type="button" class="stepper__b" data-inc="${id}" aria-label="${t("a.more")}"><svg aria-hidden="true"><use href="#i-plus"/></svg></button>
          </div>
          <p class="line__sum">${money(it.price * q)}</p>
        </div>
      </li>`;
    }).join("");
    if (lang === "en") $$(".line__unit", list).forEach((p) => (p.textContent = p.textContent.replace("c/u", "each")));
    $("#cartEmpty").hidden = n > 0;
    $("#orderForm").hidden = n === 0;
  }

  function bump() {
    if (reduceMQ.matches) return;
    [$("#dockCart"), $("#cartBtnTop")].forEach((el) => {
      el.animate([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
    });
  }

  /* Modo de entrega */
  $$('input[name="mode"]').forEach((r) => r.addEventListener("change", () => {
    const dom = $('input[name="mode"]:checked').value === "domicilio";
    $("#addrField").hidden = !dom;
    if (!dom) clearErr($("#oAddr"));
  }));

  /* ---------- Validación ---------- */
  function setErr(input, on) {
    const f = input.closest(".field");
    f.classList.toggle("is-err", on);
    input.setAttribute("aria-invalid", on ? "true" : "false");
    const err = $("#" + input.id + "-err");
    if (err) input.setAttribute("aria-describedby", err.id);
    return on;
  }
  const clearErr = (i) => setErr(i, false);
  $$(".form input").forEach((i) => i.addEventListener("input", () => clearErr(i)));

  function openWA(text) {
    const url = `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
    const w = window.open(url, "_blank", "noopener");
    if (!w) location.href = url;
    return url;
  }
  window.__lastWA = null;

  $("#orderForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#oName");
    const addr = $("#oAddr");
    const mode = $('input[name="mode"]:checked').value;
    const bad = [];
    if (setErr(name, name.value.trim().length < 2)) bad.push(name);
    if (mode === "domicilio" && setErr(addr, addr.value.trim().length < 4)) bad.push(addr);
    if (bad.length) { bad[0].focus(); return; }

    const modeTxt = { aqui: "Para comer ahí", llevar: "Para llevar", domicilio: "A domicilio" }[mode];
    const lines = Object.entries(cart).map(([id, q]) => `• ${q} × ${itemName(ITEMS[id], "es")} — ${money(ITEMS[id].price * q)}`);
    let msg = `¡Hola, Romeros! Quiero hacer un pedido:\n\n${lines.join("\n")}\n\n*Total: ${money(total())}*\n\nNombre: ${name.value.trim()}\nEntrega: ${modeTxt}`;
    if (mode === "domicilio") msg += `\nDirección: ${addr.value.trim()}`;
    const note = $("#oNote").value.trim();
    if (note) msg += `\nIndicaciones: ${note}`;
    if (lang === "en") msg += `\n\n(El cliente usó la página en inglés)`;
    window.__lastWA = openWA(msg);
  });

  /* ---------- Reservas ---------- */
  const people = $("#bPeople");
  let nPeople = 2;
  $$("[data-step]", $("#bookForm")).forEach((b) => b.addEventListener("click", () => {
    nPeople = Math.min(30, Math.max(1, nPeople + Number(b.dataset.step)));
    people.textContent = nPeople;
  }));
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  $("#bDate").min = today();

  $("#bookForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const n = $("#bName"), d = $("#bDate"), h = $("#bTime");
    const bad = [];
    if (setErr(n, n.value.trim().length < 2)) bad.push(n);
    if (setErr(d, !d.value || d.value < today())) bad.push(d);
    if (setErr(h, !h.value)) bad.push(h);
    if (bad.length) { bad[0].focus(); return; }
    const [y, m, dd] = d.value.split("-").map(Number);
    const fecha = new Date(y, m - 1, dd).toLocaleDateString("es-SV", { weekday: "long", day: "numeric", month: "long" });
    const [hh, mi] = h.value.split(":").map(Number);
    const hora = `${((hh + 11) % 12) + 1}:${String(mi).padStart(2, "0")} ${hh < 12 ? "a. m." : "p. m."}`;
    let msg = `¡Hola, Romeros! Quiero reservar una mesa:\n\nNombre: ${n.value.trim()}\nFecha: ${fecha}\nHora: ${hora}\nPersonas: ${nPeople}`;
    const note = $("#bNote").value.trim();
    if (note) msg += `\nNota: ${note}`;
    if (lang === "en") msg += `\n\n(El cliente usó la página en inglés)`;
    window.__lastWA = openWA(msg);
  });

  /* ---------- Hoja del pedido (arrastrable) ---------- */
  const sheet = $("#sheet");
  const panel = $("#sheetPanel");
  let lastFocus = null;

  function openSheet() {
    lastFocus = document.activeElement;
    sheet.setAttribute("aria-hidden", "false");
    sheet.classList.add("is-open");
    document.documentElement.classList.add("lock");
    panel.style.transform = "";
    setTimeout(() => { const f = $(".sheet__head .iconbtn"); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet(goto) {
    sheet.classList.remove("is-open");
    sheet.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("lock");
    panel.style.transform = "";
    if (goto) { const el = $(goto); el && el.scrollIntoView({ behavior: reduceMQ.matches ? "auto" : "smooth" }); }
    else if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  $("#dockCart").addEventListener("click", openSheet);
  $("#cartBtnTop").addEventListener("click", openSheet);
  sheet.addEventListener("click", (e) => {
    const c = e.target.closest("[data-close]");
    if (c) closeSheet(c.dataset.goto);
  });
  document.addEventListener("keydown", (e) => {
    if (!sheet.classList.contains("is-open")) return;
    if (e.key === "Escape") closeSheet();
    if (e.key === "Tab") {
      const f = $$('button, [href], input:not([type="hidden"]), [tabindex]:not([tabindex="-1"])', panel).filter((el) => !el.closest("[hidden]") && el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* Arrastre 1:1 con el dedo; se cierra por distancia o por velocidad */
  (() => {
    const grab = $("#sheetGrab");
    let startY = 0, dy = 0, t0 = 0, id = null;
    grab.addEventListener("pointerdown", (e) => {
      if (id !== null || e.target.closest("button")) return;
      id = e.pointerId; startY = e.clientY; dy = 0; t0 = performance.now();
      grab.setPointerCapture(id);
      panel.classList.add("is-drag");
    });
    grab.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      dy = e.clientY - startY;
      const y = dy > 0 ? dy : -Math.sqrt(-dy) * 2; // fricción hacia arriba
      panel.style.transform = `translate3d(0, ${y}px, 0)`;
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      panel.classList.remove("is-drag");
      const v = dy / Math.max(1, performance.now() - t0);
      if (dy > panel.offsetHeight * 0.3 || (v > 0.11 && dy > 24)) closeSheet();
      else panel.style.transform = "";
    };
    grab.addEventListener("pointerup", end);
    grab.addEventListener("pointercancel", end);
  })();

  /* ---------- Aviso breve ---------- */
  let toastT;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove("is-on"), 2200);
  }

  /* ---------- Parallax: transform/translate3d, solo lo visible, un rAF por cuadro ---------- */
  const parallax = (() => {
    let els = [], visible = new Set(), ticking = false, io;
    const factor = () => (innerWidth < 700 ? 0.55 : 1);
    function measure() {
      els.forEach((el) => {
        const host = el.closest("section, .hero") || el.parentElement;
        el._host = host;
      });
    }
    function frame() {
      ticking = false;
      if (reduceMQ.matches) return;
      const vh = innerHeight, f = factor();
      visible.forEach((el) => {
        const r = el._host.getBoundingClientRect();
        const delta = (r.top + r.height / 2) - vh / 2;
        const lim = el.tagName === "IMG" ? Math.max(0, el.offsetHeight * 0.07 - 1) : 140;
        const y = Math.max(-lim, Math.min(lim, -delta * Number(el.dataset.speed) * f));
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)${el.tagName === "IMG" ? " scale(1.14)" : ""}`;
      });
    }
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    function refresh() {
      if (io) io.disconnect();
      els = $$("[data-speed]");
      visible.clear();
      if (reduceMQ.matches) { els.forEach((el) => (el.style.transform = "")); return; }
      measure();
      io = new IntersectionObserver((en) => {
        en.forEach((x) => (x.isIntersecting ? visible.add(x.target) : visible.delete(x.target)));
        req();
      }, { rootMargin: "20% 0px" });
      els.forEach((el) => io.observe(el));
      req();
    }
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req, { passive: true });
    reduceMQ.addEventListener("change", refresh);
    return { refresh };
  })();

  const lockup = $(".hero .lockup");
  const onScroll = () => {
    const h = document.documentElement;
    h.classList.toggle("is-scrolled", scrollY > 8);
    h.classList.toggle("at-top", !!lockup && lockup.getBoundingClientRect().bottom > (innerWidth < 900 ? 60 : 72));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Arranque ---------- */
  $(".ribbon").addEventListener("click", (e) => e.currentTarget.classList.toggle("is-paused"));
  applyLang();
  reveal.scan();
  live();
  requestAnimationFrame(() => document.documentElement.classList.add("is-ready"));
})();
