(() => {
  const $ = (s, r = document) => r.querySelector(s), app = $("#app"), hoja = $("#hoja"), aviso = $("#aviso"), barra = $("#barra");
  const CLAVE = "distribuidor-estrella-demo2";
  const base = { carro: {}, pres: {}, agotados: [], precios: {}, pedidos: [], cliente: {}, mayor: false };
  let S; try { S = { ...base, ...JSON.parse(localStorage.getItem(CLAVE) || "{}") }; } catch { S = { ...base }; }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch { /* sin almacenamiento: sigue en memoria */ } };
  const P = Object.fromEntries(PRODUCTOS.map(p => [p.id, p])), C = Object.fromEntries(CATEGORIAS.map(c => [c.id, c]));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cop = n => "$" + Math.round(n).toLocaleString("es-CO");
  const plano = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const precio = (p, i) => S.precios[p.id + ":" + i] ?? p.p[i].precio;
  const hay = id => !S.agotados.includes(id);
  const lineas = () => Object.entries(S.carro).map(([k, q]) => { const [id, i] = k.split(":"); return { k, p: P[id], i: +i, q, pr: P[id].p[i], sub: q * precio(P[id], +i) }; });
  const total = () => lineas().reduce((s, l) => s + l.sub, 0);
  const bultos = () => lineas().flatMap(l => Array.from({ length: Math.min(l.q, 2) }, () => ({ foto: l.p.foto, caja: l.pr.caja }))).sort((a, b) => b.caja - a.caja);
  let q = "", ptab = "pedidos", tToast;
  const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("ver"); clearTimeout(tToast); tToast = setTimeout(() => e.classList.remove("ver"), 2200); };

  /* ---------- Catálogo ---------- */
  function filaHTML(p) {
    const i = S.pres[p.id] || 0, pr = p.p[i], v = precio(p, i), n = S.carro[p.id + ":" + i] || 0;
    const u0 = p.p[0], ah = i && u0.u && pr.u ? Math.round((1 - (v / pr.u) / (precio(p, 0) / u0.u)) * 100) : 0;
    const cu = pr.u > 1 ? `${cop(v / pr.u)} por unidad` : "";
    return `${foto(p, `loading="lazy"`)}<div><h3>${p.nombre}</h3><div class="pres">${p.p.map((x, j) => `<button data-a="pres" data-id="${p.id}" data-i="${j}" aria-pressed="${i === j}">${x.n}</button>`).join("")}</div></div>
    <div class="pie"><div><span class="num precio">${cop(v)}</span><div class="cu">${cu}${ah > 0 ? ` <span class="ahorro">ahorra ${ah} %</span>` : ""}</div></div>
    ${!hay(p.id) ? `<span class="noh">Agotado</span>` : n ? `<div class="cant"><button data-a="menos" data-id="${p.id}" aria-label="Quitar uno de ${p.nombre}">−</button><output>${n}</output><button data-a="sumar" data-id="${p.id}" aria-label="Agregar otro de ${p.nombre}">+</button></div>` : `<button class="mas" data-a="sumar" data-id="${p.id}" aria-label="Agregar ${p.nombre}">Agregar</button>`}</div>`;
  }
  const li = p => `<li class="prod${hay(p.id) ? "" : " agotado"}" id="p-${p.id}">${filaHTML(p)}</li>`;
  function pintarFila(id) { const e = $("#p-" + id); if (e) { e.innerHTML = filaHTML(P[id]); e.classList.toggle("agotado", !hay(id)); } }
  const LEGAL = `<p class="legal">Venta solo a mayores de 18 años. Prohíbese el expendio de bebidas embriagantes a menores de edad. El exceso de alcohol es perjudicial para la salud.</p>`;
  function seccionesHTML() {
    if (q) {
      const t = plano(q).split(/\s+/).filter(Boolean), r = PRODUCTOS.filter(p => { const h = plano(p.nombre + " " + C[p.cat].nombre); return t.every(x => h.includes(x)); });
      return `<section class="sec"><div class="ancho"><h2>${r.length ? `${r.length} ${r.length === 1 ? "producto" : "productos"}` : "Sin resultados"}</h2></div>${r.length ? `<ul class="prods ancho">${r.map(li).join("")}</ul>` : `<p class="vacio">No hay productos con “${esc(q)}”. Pruebe con “vaso”, “salchicha” o “salsa”.</p>`}${r.some(p => C[p.cat].adultos) ? `<div class="ancho">${LEGAL}</div>` : ""}</section>`;
    }
    const ult = S.pedidos[0];
    return `${ult ? `<div class="ancho"><button class="repetir" data-a="repetir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5"/></svg><span><b>Repetir mi último pedido</b>${ult.items.length} ${ult.items.length === 1 ? "producto" : "productos"}, listo en un toque</span></button></div>` : ""}
    <section class="sec"><div class="ancho"><h2>¿Qué negocio va a surtir?</h2><p>Empiece con una lista armada y ajuste cantidades.</p><div class="listas">${LISTAS.map(l => `<button data-a="lista" data-id="${l.id}">${foto(l.foto)}<span>${l.nombre}</span></button>`).join("")}</div></div></section>` +
      CATEGORIAS.map(c => `<section class="sec" id="c-${c.id}"><div class="ancho"><h2>${c.nombre}</h2></div><ul class="prods ancho">${PRODUCTOS.filter(p => p.cat === c.id).map(li).join("")}</ul>${c.adultos ? `<div class="ancho">${LEGAL}</div>` : ""}</section>`).join("");
  }
  function catalogo() {
    app.innerHTML = `<header class="cab"><div class="ancho"><h1 class="marca" style="font-family:inherit">Distribuidor de la<b>Estrella ${estrella()}</b></h1><p>Arme su pedido y llega listo por WhatsApp.</p><img class="surtido" src="img/portada.webp" width="900" height="800" alt="Carretilla con cajas y productos del surtido" fetchpriority="high"></div></header>
    <div class="buscar"><div class="ancho"><label><svg viewBox="0 0 24 24" fill="none" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/></svg><input id="q" type="search" placeholder="Buscar vasos, salchicha, salsa…" aria-label="Buscar productos" autocomplete="off" value="${esc(q)}"></label></div></div>
    <nav class="tabs" aria-label="Categorías"><div>${CATEGORIAS.map(c => `<button data-a="cat" data-id="${c.id}">${c.nombre}</button>`).join("")}</div></nav>
    <main id="lista">${seccionesHTML()}</main>
    <footer><p>${NEGOCIO.direccion}</p><a href="#panel">Ver el panel del administrador</a><a href="creditos.html">Créditos de las fotos</a><p>Demo preparada por JC Soluciones Tecnológicas</p></footer>`;
    pintarBarra(); marcar();
  }
  const refrescar = () => { $("#lista").innerHTML = seccionesHTML(); };
  function marcar() {
    const t = document.querySelectorAll(".tabs button"); if (!t.length) return;
    let act = ""; CATEGORIAS.forEach(c => { const s = $("#c-" + c.id); if (s && s.getBoundingClientRect().top < 200) act = c.id; });
    t.forEach(b => { const on = b.dataset.id === act; if ((b.getAttribute("aria-current") === "true") !== on) { b.setAttribute("aria-current", on); if (on) { const n = $(".tabs"); n.scrollLeft = b.offsetLeft - 60; } } });
  }
  addEventListener("scroll", marcar, { passive: true });

  function pintarBarra(nuevos = 0) {
    const n = lineas().length; barra.hidden = !n || location.hash === "#panel"; if (!n) { barra.innerHTML = ""; return; }
    const b = bultos().slice(0, 8);
    barra.innerHTML = `<div class="in"><div class="carro">${carretilla(b, Math.min(nuevos, b.length), 110)}</div><div class="tot"><b>${cop(total())}</b>${n} ${n === 1 ? "producto" : "productos"}</div><button class="pri" data-a="ver">Ver pedido</button></div>`;
  }
  function sumar(id, d) {
    const k = id + ":" + (S.pres[id] || 0); S.carro[k] = (S.carro[k] || 0) + d; if (S.carro[k] <= 0) delete S.carro[k];
    guardar(); pintarFila(id); pintarBarra(d > 0 ? 1 : 0);
  }
  const conEdad = (id, f) => {
    if (!C[P[id].cat].adultos || S.mayor) return f();
    aviso.innerHTML = `<h2>¿Es mayor de 18 años?</h2><p>Las cervezas y licores se venden solo a mayores de edad.</p><button class="pri ancha" data-a="edad-si">Sí, soy mayor de edad</button><button class="sec2" data-a="cerrar-aviso">No</button>`;
    aviso._f = f; aviso.showModal();
  };

  /* ---------- Hojas ---------- */
  function abrir(html) { hoja.innerHTML = html; hoja.scrollTop = 0; if (!hoja.open) { hoja.showModal(); history.pushState({ hoja: 1 }, ""); } }
  function cerrar() { if (hoja.open) { hoja.close(); if (history.state?.hoja) history.back(); } }
  addEventListener("popstate", () => { if (hoja.open) hoja.close(); });
  hoja.addEventListener("cancel", e => { e.preventDefault(); cerrar(); });
  const hcab = t => `<div class="hcab"><h2>${t}</h2><button data-a="cerrar" aria-label="Cerrar">×</button></div>`;

  let listaAbierta;
  function verLista(id) {
    const L = listaAbierta = LISTAS.find(l => l.id === id), it = L.items.filter(([x]) => hay(x));
    const t = it.reduce((s, [x, i, n]) => s + n * precio(P[x], i), 0);
    abrir(hcab(L.nombre) + `<div class="hc"><p>Lista de ejemplo para arrancar. Después puede cambiar cantidades o quitar productos.</p>${it.map(([x, i, n]) => `<div class="lin"><div>${P[x].nombre}<small>${n} × ${P[x].p[i].n}</small></div><span class="num">${cop(n * precio(P[x], i))}</span></div>`).join("")}<button class="pri ancha" data-a="cargar-lista">Cargar todo: ${cop(t)}</button></div>`);
  }
  function cargar(items) {
    let n = 0; items.forEach(([id, i, c]) => { if (!P[id] || !hay(id)) return; S.carro[id + ":" + i] = (S.carro[id + ":" + i] || 0) + c; S.pres[id] = i; n++; });
    guardar(); refrescar(); pintarBarra(12); return n;
  }

  const FORM = ["nombre", "negocio", "direccion", "nota"];
  const op = (n, t, v, act) => `<fieldset class="op"><legend>${t}</legend><div>${v.map(x => `<label><input type="radio" name="${n}" value="${x}" ${x === act ? "checked" : ""}><span>${x}</span></label>`).join("")}</div></fieldset>`;
  function verPedido() {
    const L = lineas(), c = S.cliente; if (!L.length) return cerrar();
    const b = bultos().slice(0, 9), ent = c.entrega || "Domicilio";
    abrir(hcab("Su pedido") + `<form class="hc" novalidate><div class="carga">${carretilla(b, b.length, 170)}<p><b>${cop(total())}</b>${L.length} ${L.length === 1 ? "producto" : "productos"}. El domicilio lo confirma el negocio.</p></div>
    ${L.map(l => `<div class="lin"><div>${l.p.nombre}<small>${l.pr.n} · ${cop(l.sub)}</small></div><div class="cant"><button type="button" data-a="l-menos" data-k="${l.k}" aria-label="Quitar uno de ${l.p.nombre}">−</button><output>${l.q}</output><button type="button" data-a="l-mas" data-k="${l.k}" aria-label="Agregar otro de ${l.p.nombre}">+</button></div></div>`).join("")}
    <label class="campo">Su nombre<input name="nombre" autocomplete="name" value="${esc(c.nombre)}"><span class="err" id="e-nombre"></span></label>
    <label class="campo">Nombre del negocio (opcional)<input name="negocio" autocomplete="organization" value="${esc(c.negocio)}"></label>
    ${op("entrega", "Entrega", ["Domicilio", "Recojo en el local"], ent)}
    <label class="campo" id="c-dir" ${ent !== "Domicilio" ? "hidden" : ""}>Dirección<input name="direccion" autocomplete="street-address" value="${esc(c.direccion)}"><span class="err" id="e-direccion"></span></label>
    ${op("pago", "Forma de pago", ["Efectivo", "Transferencia", "Datáfono"], c.pago || "Efectivo")}
    <label class="campo">Nota (opcional)<textarea name="nota" rows="2">${esc(c.nota)}</textarea></label>
    <button class="pri ancha" type="submit">Revisar el mensaje</button></form>`);
  }
  const leer = () => { const f = $("form", hoja); if (!f) return; const d = new FormData(f); FORM.forEach(k => S.cliente[k] = (d.get(k) || "").trim()); S.cliente.entrega = d.get("entrega"); S.cliente.pago = d.get("pago"); guardar(); };
  function mensaje(num) {
    const c = S.cliente;
    return `Hola, quiero hacer este pedido:\n\n*Pedido #${num}*\n${lineas().map(l => `• ${l.q} × ${l.p.nombre} (${l.pr.n}): ${cop(l.sub)}`).join("\n")}\n\n*Total productos: ${cop(total())}*\n\nCliente: ${c.nombre}${c.negocio ? `\nNegocio: ${c.negocio}` : ""}\nEntrega: ${c.entrega}${c.entrega === "Domicilio" ? `\nDirección: ${c.direccion}` : ""}\nPago: ${c.pago}${c.nota ? `\nNota: ${c.nota}` : ""}\n\n(Pedido de prueba: productos y precios de ejemplo)`;
  }
  const numero = () => String(S.pedidos.length + 1).padStart(4, "0");
  function revisar() {
    leer(); const c = S.cliente; let malo;
    const falta = (k, t) => { $("#e-" + k).textContent = t; $(`[name=${k}]`, hoja).setAttribute("aria-invalid", "true"); malo ||= $(`[name=${k}]`, hoja); };
    $("#e-nombre").textContent = $("#e-direccion").textContent = "";
    if (!c.nombre) falta("nombre", "Escriba su nombre para saber de quién es el pedido.");
    if (c.entrega === "Domicilio" && !c.direccion) falta("direccion", "Escriba la dirección de entrega.");
    if (malo) return malo.focus();
    abrir(hcab("Así llega el pedido") + `<div class="hc"><p>El negocio lo recibe escrito, sin copiar nada a mano.</p><div class="chat"><pre>${esc(mensaje(numero())).replace(/\*(.+?)\*/g, "<b>$1</b>")}</pre></div><button class="pri ancha" data-a="enviar">Enviar por WhatsApp</button><button class="sec2" data-a="ver">Cambiar algo</button><p class="nota">En esta demo el mensaje va a José Lugo, de JC Soluciones Tecnológicas, no al negocio.</p></div>`);
  }
  function enviar() {
    const num = numero(), t = mensaje(num), c = { ...S.cliente };
    const w = window.open(`https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(t)}`, "_blank", "noopener");
    S.pedidos.unshift({ num, fecha: Date.now(), cliente: c, total: total(), listo: false, items: lineas().map(l => [l.p.id, l.i, l.q]) });
    S.pedidos = S.pedidos.slice(0, 30); S.carro = {}; S.cliente.nota = ""; q = ""; $("#q").value = ""; guardar();
    abrir(hcab(`Pedido #${num}`) + `<div class="hc"><div class="carga">${carretilla(["tomate", "salchi", "vaso7"].map((f, i) => ({ caja: i < 2, foto: f })), 3, 120)}<p><b>Listo para enviar</b></p></div><p>Toque enviar dentro de WhatsApp para terminar. La próxima vez puede repetir este pedido con un toque.</p><button class="pri ancha" data-a="cerrar">Volver al catálogo</button><button class="sec2" data-a="ir-panel">Ver cómo lo recibe el administrador</button></div>`);
    refrescar(); pintarBarra();
  }

  /* ---------- Panel ---------- */
  function panel() {
    const cont = ptab === "pedidos"
      ? (S.pedidos.length ? S.pedidos.map((o, i) => `<article class="ped${o.listo ? " listo" : ""}"><h3><span>#${o.num} ${esc(o.cliente.negocio || o.cliente.nombre)}</span><span>${cop(o.total)}</span></h3><p>${new Date(o.fecha).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })} · ${esc(o.cliente.entrega)}${o.cliente.entrega === "Domicilio" ? ` · ${esc(o.cliente.direccion)}` : ""} · ${esc(o.cliente.pago)}</p><ul>${o.items.map(([id, p, n]) => `<li>${n} × ${P[id].nombre} (${P[id].p[p].n})</li>`).join("")}</ul><button class="estado" data-a="listo" data-i="${i}">${o.listo ? "Despachado. Deshacer" : "Marcar despachado"}</button></article>`).join("") : `<p class="vacio">Todavía no hay pedidos. Haga uno de prueba en el catálogo y aparecerá aquí.</p>`)
      : CATEGORIAS.map(c => `<h2 style="font-size:30px;color:var(--azul);margin:22px 0 8px">${c.nombre}</h2>` + PRODUCTOS.filter(p => p.cat === c.id).map(p => `<div class="pp" id="pp-${p.id}">${foto(p, `loading="lazy"`)}<b>${p.nombre}</b><button class="sw" role="switch" aria-checked="${hay(p.id)}" data-a="stock" data-id="${p.id}" aria-label="${p.nombre} disponible"><span>${hay(p.id) ? "Hay" : "Agotado"}</span><i></i></button><div class="pre">${p.p.map((x, i) => `<label>${x.n}<input inputmode="numeric" data-precio="${p.id}:${i}" value="${precio(p, i).toLocaleString("es-CO")}"></label>`).join("")}</div></div>`).join("")).join("");
    app.innerHTML = `<header class="pcab"><div class="ancho"><a href="#">Volver al catálogo</a><h1>Panel del administrador</h1><p>Demo: los cambios solo se guardan en este celular.</p><div class="ptabs"><button data-a="ptab" data-id="pedidos" aria-current="${ptab === "pedidos"}">Pedidos</button><button data-a="ptab" data-id="productos" aria-current="${ptab === "productos"}">Productos y precios</button></div></div></header><main class="ancho" style="padding-top:10px">${cont}</main>`;
    barra.hidden = true;
  }
  const ruta = () => { if (hoja.open) hoja.close(); location.hash === "#panel" ? panel() : catalogo(); scrollTo(0, 0); };
  addEventListener("hashchange", ruta);

  /* ---------- Eventos ---------- */
  const A = {
    pres: d => { S.pres[d.id] = +d.i; guardar(); pintarFila(d.id); },
    sumar: d => conEdad(d.id, () => sumar(d.id, 1)), menos: d => sumar(d.id, -1),
    cat: d => { if (q) { q = $("#q").value = ""; refrescar(); } $("#c-" + d.id).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); },
    lista: d => verLista(d.id), "cargar-lista": () => { cargar(listaAbierta.items); cerrar(); toast("Lista cargada en la carretilla"); },
    repetir: () => { const n = S.pedidos[0].items, f = () => { const x = cargar(n); toast(x < n.length ? "Cargado, menos lo que está agotado" : "Su último pedido está cargado"); }; const a = n.find(([id]) => C[P[id].cat].adultos); a ? conEdad(a[0], f) : f(); },
    ver: verPedido, cerrar, enviar, "cerrar-aviso": () => aviso.close(),
    "edad-si": () => { S.mayor = true; guardar(); aviso.close(); aviso._f?.(); },
    "l-mas": d => linea(d.k, 1), "l-menos": d => linea(d.k, -1),
    "ir-panel": () => { hoja.close(); ptab = "pedidos"; location.hash = "panel"; },
    ptab: d => { ptab = d.id; panel(); },
    listo: d => { S.pedidos[d.i].listo = !S.pedidos[d.i].listo; guardar(); panel(); },
    stock: (d, b) => { const h = hay(d.id); S.agotados = h ? [...S.agotados, d.id] : S.agotados.filter(x => x !== d.id); if (h) Object.keys(S.carro).forEach(k => k.startsWith(d.id + ":") && delete S.carro[k]); guardar(); b.setAttribute("aria-checked", !h); b.firstElementChild.textContent = h ? "Agotado" : "Hay"; }
  };
  function linea(k, d) { leer(); S.carro[k] += d; if (S.carro[k] <= 0) delete S.carro[k]; guardar(); refrescar(); pintarBarra(); const y = hoja.scrollTop; verPedido(); hoja.scrollTop = y; hoja.querySelectorAll(".nuevo").forEach(e => e.classList.remove("nuevo")); }
  document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) A[b.dataset.a]?.(b.dataset, b); });
  document.addEventListener("submit", e => { e.preventDefault(); revisar(); });
  document.addEventListener("input", e => { if (e.target.id === "q") { q = e.target.value.trim(); refrescar(); if (q) { const l = $(".buscar"); if (l.getBoundingClientRect().top > 0) scrollTo(0, l.offsetTop); } } });
  document.addEventListener("change", e => {
    if (e.target.name === "entrega") $("#c-dir").hidden = e.target.value !== "Domicilio";
    const k = e.target.dataset?.precio; if (k) { const n = +e.target.value.replace(/\D/g, ""); if (n) { S.precios[k] = n; guardar(); toast("Precio actualizado en el catálogo"); } const [id, i] = k.split(":"); e.target.value = precio(P[id], +i).toLocaleString("es-CO"); }
  });
  ruta();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
