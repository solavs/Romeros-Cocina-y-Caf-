/*
  ============================================================
  CAPA DE DATOS
  ------------------------------------------------------------
  El resto del sistema SOLO usa esta interfaz (todas devuelven promesas):

    Datos.listar(coleccion)                 -> Promise<Array>
    Datos.obtener(coleccion, id)            -> Promise<Object|null>
    Datos.crear(coleccion, objeto)          -> Promise<Object>   (asigna id si falta)
    Datos.actualizar(coleccion, id, cambios)-> Promise<Object>
    Datos.borrar(coleccion, id)             -> Promise<void>
    Datos.subirArchivo(archivo)             -> Promise<string>   (URL o data-URL del archivo)
    Datos.reiniciar()                       -> Promise<void>     (solo modo demo)
    Datos.vacia()                           -> Promise<boolean>  (¿sin datos todavía?)
    Datos.urlArchivo(ruta)                  -> Promise<string>   (URL para ver un comprobante)
    Datos.iniciarSesion(usuario, clave)     -> Promise<boolean>  (panel de administración)
    Datos.cerrarSesion() / Datos.conSesion()

  Colecciones: "reservas", "clientes", "bloqueos", "ajustes".
  Cambiar a Supabase = poner datos.proveedor = "supabase" en config.js
  (y crear las tablas de produccion/supabase.sql). No hay que tocar nada más.
  ============================================================
*/
(function () {
  const CONFIG = window.HOTEL_CONFIG;
  const COLECCIONES = ["reservas", "clientes", "bloqueos", "ajustes"];

  function nuevoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  const copia = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));

  /* ---------- Adaptador localStorage (modo demo) ---------- */
  function adaptadorLocal() {
    const PREFIJO = "hotel-demo:" + (CONFIG.prefijoCodigo || "HD") + ":";
    const clave = (c) => PREFIJO + c;
    const memoria = {}; // respaldo si localStorage no está disponible (modo privado estricto)

    function leer(c) {
      try {
        const txt = localStorage.getItem(clave(c));
        return txt ? JSON.parse(txt) : [];
      } catch (e) {
        return memoria[c] ? copia(memoria[c]) : [];
      }
    }
    function escribir(c, filas) {
      try {
        localStorage.setItem(clave(c), JSON.stringify(filas));
      } catch (e) {
        if (e && e.name === "QuotaExceededError") {
          throw new Error("El almacenamiento del navegador está lleno. Usa “Reiniciar demo” para liberar espacio.");
        }
        memoria[c] = copia(filas);
      }
      // Avisa a otras pestañas abiertas (sitio público y panel a la vez).
      try { window.dispatchEvent(new CustomEvent("datos:cambio", { detail: { coleccion: c } })); } catch (e) {}
    }
    function validar(c) {
      if (!COLECCIONES.includes(c)) throw new Error("Colección desconocida: " + c);
    }

    return {
      async listar(c) { validar(c); return leer(c); },
      async obtener(c, id) { validar(c); return leer(c).find((f) => f.id === id) || null; },
      async crear(c, obj) {
        validar(c);
        const filas = leer(c);
        const fila = Object.assign({}, copia(obj));
        if (!fila.id) fila.id = nuevoId();
        if (!fila.creado) fila.creado = new Date().toISOString();
        if (filas.some((f) => f.id === fila.id)) throw new Error("Ya existe un registro con ese id.");
        filas.push(fila);
        escribir(c, filas);
        return copia(fila);
      },
      async actualizar(c, id, cambios) {
        validar(c);
        const filas = leer(c);
        const i = filas.findIndex((f) => f.id === id);
        if (i < 0) throw new Error("No se encontró el registro.");
        filas[i] = Object.assign({}, filas[i], copia(cambios), { id, actualizado: new Date().toISOString() });
        escribir(c, filas);
        return copia(filas[i]);
      },
      async borrar(c, id) {
        validar(c);
        escribir(c, leer(c).filter((f) => f.id !== id));
      },
      async subirArchivo(archivo) {
        // En modo demo el comprobante se guarda reducido dentro del navegador.
        if (archivo.type && archivo.type.startsWith("image/")) return reducirImagen(archivo, 1100, 0.72);
        if (archivo.size > 1.5 * 1024 * 1024) throw new Error("El archivo pesa más de 1.5 MB. Sube una foto o un PDF más liviano.");
        return leerComoDataUrl(archivo);
      },
      async reiniciar() {
        COLECCIONES.forEach((c) => { try { localStorage.removeItem(clave(c)); } catch (e) {} delete memoria[c]; });
        try { localStorage.removeItem(PREFIJO + "sembrado"); } catch (e) {}
      },
      async vacia() {
        try { return !localStorage.getItem(PREFIJO + "sembrado"); } catch (e) { return !memoria.__sembrado; }
      },
      async marcarSembrado() {
        try { localStorage.setItem(PREFIJO + "sembrado", new Date().toISOString()); } catch (e) { memoria.__sembrado = true; }
      },
      // Sesión de demo: usuario y contraseña de config.js (adminDemo).
      async iniciarSesion(usuario, clave) {
        const ok = String(usuario).trim().toLowerCase() === CONFIG.adminDemo.usuario && clave === CONFIG.adminDemo.contrasena;
        if (ok) try { sessionStorage.setItem("hotel:admin", "1"); } catch (e) {}
        return ok;
      },
      async urlArchivo(ruta) { return ruta; },   // en la demo el archivo ya es una data-URL
      cerrarSesion() { try { sessionStorage.removeItem("hotel:admin"); } catch (e) {} },
      conSesion() { try { return sessionStorage.getItem("hotel:admin") === "1"; } catch (e) { return false; } }
    };
  }

  /* ---------- Adaptador Supabase (producción) ----------
     Usa la API REST de Supabase (PostgREST) con la clave pública "anon".
     Las reglas de seguridad (RLS) de produccion/supabase.sql deciden qué puede
     leer o escribir cada quien. Nunca pongas aquí la clave "service_role". */
  function adaptadorSupabase() {
    const { url, anonKey } = CONFIG.datos.supabase || {};
    if (!url || !anonKey) throw new Error("Falta datos.supabase.url o anonKey en config.js");
    const base = url.replace(/\/$/, "") + "/rest/v1/";
    function cabeceras(extra) {
      const token = sessionStorage.getItem("hotel:token") || anonKey; // token del usuario si inició sesión
      return Object.assign({ apikey: anonKey, Authorization: "Bearer " + token, "Content-Type": "application/json" }, extra || {});
    }
    async function pedir(ruta, opciones) {
      const r = await fetch(base + ruta, opciones);
      if (!r.ok) {
        const t = await r.text();
        // 23P01 = violación de la restricción que impide reservas cruzadas.
        if (t.includes("23P01")) throw new Error("Esa habitación ya está ocupada en esas fechas.");
        throw new Error("Error del servidor (" + r.status + "): " + t);
      }
      return r.status === 204 ? null : r.json();
    }
    // Cada fila se guarda como { id, datos (jsonb) } para no depender de columnas fijas.
    const aObjeto = (fila) => Object.assign({}, fila.datos, { id: fila.id });
    const personal = () => !!sessionStorage.getItem("hotel:token");   // ¿hay un empleado con sesión?
    return {
      async listar(c) {
        if (!personal()) {
          // Visitantes del sitio: solo la ocupación (vista sin nombres ni teléfonos) y nada de clientes.
          if (c === "reservas") c = "reservas_publicas";
          if (c === "clientes") return [];
        }
        return (await pedir(c + "?select=id,datos&order=creado.asc", { headers: cabeceras() })).map(aObjeto);
      },
      async obtener(c, id) {
        if (!personal() && c !== "ajustes" && c !== "bloqueos") return null;
        const f = await pedir(c + "?select=id,datos&id=eq." + encodeURIComponent(id), { headers: cabeceras() }); return f[0] ? aObjeto(f[0]) : null;
      },
      async crear(c, obj) {
        const id = obj.id || nuevoId();
        const datos = Object.assign({}, obj, { id, creado: obj.creado || new Date().toISOString() });
        if (!personal()) {   // el visitante puede insertar pero no leer: se devuelve lo enviado
          await pedir(c, { method: "POST", headers: cabeceras({ Prefer: "return=minimal" }), body: JSON.stringify({ id, datos }) });
          return datos;
        }
        const f = await pedir(c, { method: "POST", headers: cabeceras({ Prefer: "return=representation" }), body: JSON.stringify({ id, datos }) });
        return aObjeto(f[0]);
      },
      async actualizar(c, id, cambios) {
        const actual = await this.obtener(c, id);
        if (!actual) throw new Error("No se encontró el registro.");
        const datos = Object.assign({}, actual, cambios, { id, actualizado: new Date().toISOString() });
        const f = await pedir(c + "?id=eq." + encodeURIComponent(id), { method: "PATCH", headers: cabeceras({ Prefer: "return=representation" }), body: JSON.stringify({ datos }) });
        return aObjeto(f[0]);
      },
      async borrar(c, id) { await pedir(c + "?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: cabeceras() }); },
      async subirArchivo(archivo) {
        const nombre = "comprobantes/" + nuevoId() + "-" + archivo.name.replace(/[^\w.-]/g, "_");
        const r = await fetch(url.replace(/\/$/, "") + "/storage/v1/object/" + nombre, {
          method: "POST", headers: { apikey: anonKey, Authorization: "Bearer " + (sessionStorage.getItem("hotel:token") || anonKey), "Content-Type": archivo.type }, body: archivo
        });
        if (!r.ok) throw new Error("No se pudo subir el archivo.");
        return nombre; // ruta privada; el panel la abre con una URL firmada
      },
      async reiniciar() { throw new Error("Reiniciar solo existe en modo demo."); },
      async vacia() { return false; },
      async marcarSembrado() {},
      // Supabase Auth: cada empleado entra con su correo y contraseña.
      async iniciarSesion(correo, clave) {
        const r = await fetch(url.replace(/\/$/, "") + "/auth/v1/token?grant_type=password", {
          method: "POST", headers: { apikey: anonKey, "Content-Type": "application/json" },
          body: JSON.stringify({ email: String(correo).trim(), password: clave })
        });
        if (!r.ok) return false;
        const j = await r.json();
        try { sessionStorage.setItem("hotel:token", j.access_token); } catch (e) {}
        return true;
      },
      // URL firmada por 10 minutos para que el personal vea un comprobante privado.
      async urlArchivo(ruta) {
        const base = url.replace(/\/$/, "");
        const r = await fetch(base + "/storage/v1/object/sign/" + ruta, {
          method: "POST", headers: { apikey: anonKey, Authorization: "Bearer " + (sessionStorage.getItem("hotel:token") || anonKey), "Content-Type": "application/json" },
          body: JSON.stringify({ expiresIn: 600 })
        });
        if (!r.ok) throw new Error("No se pudo abrir el archivo.");
        const j = await r.json();
        return base + "/storage/v1" + j.signedURL;
      },
      cerrarSesion() { try { sessionStorage.removeItem("hotel:token"); } catch (e) {} },
      conSesion() { try { return !!sessionStorage.getItem("hotel:token"); } catch (e) { return false; } }
    };
  }

  /* ---------- Utilidades de archivos ---------- */
  function leerComoDataUrl(archivo) {
    return new Promise((ok, mal) => {
      const lector = new FileReader();
      lector.onload = () => ok(lector.result);
      lector.onerror = () => mal(new Error("No se pudo leer el archivo."));
      lector.readAsDataURL(archivo);
    });
  }
  function reducirImagen(archivo, lado, calidad) {
    return new Promise((ok, mal) => {
      const img = new Image();
      const u = URL.createObjectURL(archivo);
      img.onload = () => {
        const k = Math.min(1, lado / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        ok(c.toDataURL("image/jpeg", calidad));
      };
      img.onerror = () => { URL.revokeObjectURL(u); mal(new Error("La imagen no se pudo abrir. Prueba con una foto JPG o PNG.")); };
      img.src = u;
    });
  }

  const proveedor = (CONFIG.datos && CONFIG.datos.proveedor) || "local";
  window.Datos = proveedor === "supabase" ? adaptadorSupabase() : adaptadorLocal();
  window.Datos.proveedor = proveedor;
})();
