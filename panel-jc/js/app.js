import * as M from './motor.js';

const DEMO = new URLSearchParams(location.search).has('demo');
const CLAVE = 'panel-jc';
const $ = (s, r = document) => r.querySelector(s);
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let db = M.vacio();
let danado = false;
let buscar = '';
let filtro = 'Pendientes';

function cargar() {
  if (DEMO) { db = M.ejemplo(); return; }
  let crudo = null;
  try {
    crudo = localStorage.getItem(CLAVE);
    db = crudo ? M.validar(JSON.parse(crudo)) : M.vacio();
  } catch {
    // Nunca se pisa un dato ilegible: queda guardado aparte.
    danado = true;
    try { if (crudo) localStorage.setItem(`${CLAVE}-ilegible`, crudo); } catch { /* sin espacio */ }
  }
}
function guardar() {
  if (DEMO) return true;
  try { localStorage.setItem(CLAVE, JSON.stringify(db)); return true; } catch {
    toast('No se pudo guardar en este navegador. Descarga una copia ahora desde Ajustes.'); return false;
  }
}
// Aplica un cambio, lo guarda y permite deshacerlo.
function cambiar(fn, texto) {
  const antes = JSON.stringify(db);
  fn();
  const ok = guardar();
  pintar();
  if (ok && texto) toast(texto, () => { db = JSON.parse(antes); guardar(); pintar(); });
}
let reloj;
function toast(texto, deshacer) {
  const t = $('#toast');
  t.innerHTML = `<span>${e(texto)}</span>${deshacer ? '<button>Deshacer</button>' : ''}`;
  if (deshacer) $('button', t).onclick = () => { t.className = ''; deshacer(); };
  t.className = 'ver';
  clearTimeout(reloj); reloj = setTimeout(() => { t.className = ''; }, 7000);
}

const cliente = (id) => db.clientes.find((c) => c.id === id) || { nombre: 'Sin cliente' };
const proyecto = (id) => db.proyectos.find((p) => p.id === id);
const url = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const dias = (f) => {
  const d = M.diasEntre(M.hoy(), f);
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  return d < 0 ? `hace ${plural(-d, 'día', 'días')}` : `en ${d} días`;
};
const clase = (s) => ({ Vencido: 'mal', 'Vence hoy': 'ojo', Pagado: 'bien', Entregado: 'bien', 'En revisión': 'ojo' }[s] || '');
const nada = (titulo, texto, boton) => `<div class="nada"><h3>${titulo}</h3><p>${texto}</p>${boton || ''}</div>`;

function filaCobro(c) {
  const cl = cliente(c.clienteId); const est = M.estadoCobro(c); const tel = M.telefono(cl.whatsapp);
  const cuando = c.pagado ? `Pagado el ${M.fechaLarga(c.pagado)}` : `${est === 'Vencido' ? 'Venció' : 'Vence'} ${dias(c.vence)}`;
  return `<li class="fila">
    <button class="quien" data-ficha="cobro" data-id="${e(c.id)}"><strong>${e(cl.nombre)}</strong><small>${e(c.concepto)}${c.mensual && !c.concepto.startsWith('Mensualidad') ? ' · mensual' : ''}</small></button>
    <span class="cuando ${clase(est)}">${cuando}</span>
    <b class="valor">${M.pesos(c.valor)}</b>
    <span class="hacer">${c.pagado ? `<button data-anular="${e(c.id)}">Anular pago</button>` : `
      ${tel ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(M.mensajeCobro(cl, c))}">Recordar</a>` : ''}
      <button class="btn fuerte" data-pagar="${e(c.id)}">Ya pagó</button>`}</span>
  </li>`;
}
function filaProyecto(p) {
  const l = url(p.enlace); const abierto = !['Entregado', 'Pausado'].includes(p.estado);
  const suyos = db.cobros.filter((c) => c.proyectoId === p.id);
  const debe = suyos.filter((c) => !c.pagado).reduce((t, c) => t + c.valor, 0);
  const tarde = abierto && p.entrega && p.entrega < M.hoy();
  return `<li class="fila">
    <button class="quien" data-ficha="proyecto" data-id="${e(p.id)}"><strong>${e(p.nombre)}</strong><small>${e(cliente(p.clienteId).nombre)}</small></button>
    <span class="cuando ${tarde ? 'mal' : ''}">${abierto && p.entrega ? `Entrega ${dias(p.entrega)}` : ''}</span>
    <b class="valor">${debe ? `${M.pesos(debe)}<small>por cobrar</small>` : suyos.length ? '<small>Al día</small>' : ''}</b>
    <span class="hacer">${l ? `<a class="btn" href="${e(l)}" target="_blank" rel="noopener">Abrir</a>` : ''}
      <select data-estado="${e(p.id)}" aria-label="Estado de ${e(p.nombre)}">${M.ESTADOS.map((s) => `<option ${s === p.estado ? 'selected' : ''}>${s}</option>`).join('')}</select></span>
  </li>`;
}
const cabeza = (titulo, boton = '') => `<div class="cabeza"><h1>${titulo}</h1>${boton}</div>`;
const buscador = (texto) => `<input id="buscar" type="search" value="${e(buscar)}" placeholder="${texto}" aria-label="${texto}">`;
const plano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const coincide = (...t) => plano(t.join(' ')).includes(plano(buscar.trim()));

const vistas = {
  resumen() {
    if (!db.clientes.length) {
      return cabeza('Resumen') + nada('Empieza por tu primer cliente', 'Agrega el negocio que ya te dijo que sí. Al crear su proyecto, el panel prepara los cobros.', '<button class="btn fuerte" data-ficha="cliente">Agregar cliente</button> <a class="btn" href="?demo=1">Ver con datos de ejemplo</a>');
    }
    const r = M.resumen(db); const max = Math.max(...r.meses.map((m) => m.total), 1);
    const sinCopia = !DEMO && (!db.ultimaCopia || M.diasEntre(db.ultimaCopia, M.hoy()) > 7);
    return `${cabeza('Resumen', '<button class="btn fuerte" data-ficha="proyecto">Nuevo proyecto</button>')}
      ${sinCopia ? '<p class="aviso">Tus datos viven solo en este navegador y no tienes una copia reciente. <button data-copia>Descargar copia</button></p>' : ''}
      <section class="caja">
        <div class="cifra"><span>Te deben</span><b>${M.pesos(r.porCobrar)}</b>
          <small class="${r.nVencidos ? 'mal' : ''}">${r.nVencidos ? `${M.pesos(r.vencido)} en ${plural(r.nVencidos, 'cobro vencido', 'cobros vencidos')}` : 'Nada vencido'}</small></div>
        <div class="cifra"><span>Recibido este mes</span><b>${M.pesos(r.recibidoMes)}</b><small>${plural(r.activos, 'proyecto activo', 'proyectos activos')}</small></div>
        <figure><figcaption>Recibido por mes</figcaption><div class="barras">${r.meses.map((m) => `<div title="${M.pesos(m.total)}"><small>${m.total ? M.pesos(m.total) : ''}</small><i style="height:${Math.round((m.total / max) * 84)}px"></i><span>${M.mesCorto(m.clave)}</span></div>`).join('')}</div></figure>
      </section>
      <section><h2>A quién cobrarle</h2>${r.cobrar.length ? `<ul class="lista">${r.cobrar.map(filaCobro).join('')}</ul>` : nada('Nada por cobrar esta semana', 'Aquí aparecen los cobros vencidos y los que vencen en los próximos 7 días.')}</section>
      <section><h2>Próximas entregas</h2>${r.entregas.length ? `<ul class="lista">${r.entregas.map(filaProyecto).join('')}</ul>` : nada('Sin entregas pendientes', 'Los proyectos activos con fecha de entrega aparecen aquí.')}</section>`;
  },
  clientes() {
    const l = db.clientes.filter((c) => coincide(c.nombre, c.tipo, c.municipio, c.contacto)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    return `${cabeza('Clientes', '<button class="btn fuerte" data-ficha="cliente">Agregar cliente</button>')}
      ${db.clientes.length ? `<div class="filtros">${buscador('Buscar cliente')}</div>` : ''}
      ${l.length ? `<ul class="lista">${l.map((c) => {
        const debe = db.cobros.filter((k) => k.clienteId === c.id && !k.pagado).reduce((t, k) => t + k.valor, 0);
        const tel = M.telefono(c.whatsapp);
        return `<li class="fila"><button class="quien" data-ficha="cliente" data-id="${e(c.id)}"><strong>${e(c.nombre)}</strong><small>${e([c.tipo, c.municipio].filter(Boolean).join(' · '))}</small></button>
          <span class="cuando">${plural(db.proyectos.filter((p) => p.clienteId === c.id).length, 'proyecto', 'proyectos')}</span>
          <b class="valor">${debe ? `${M.pesos(debe)}<small>por cobrar</small>` : '<small>Al día</small>'}</b>
          <span class="hacer">${tel ? `<a class="btn" href="https://wa.me/${tel}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="btn" data-ficha="proyecto" data-cliente="${e(c.id)}">Nuevo proyecto</button></span></li>`;
      }).join('')}</ul>` : db.clientes.length ? nada('Sin resultados', 'Prueba con otro nombre o municipio.') : nada('Todavía no hay clientes', 'Agrega el primero para poder crear proyectos y cobros.')}`;
  },
  proyectos() {
    const l = db.proyectos.filter((p) => coincide(p.nombre, cliente(p.clienteId).nombre, p.estado)).sort((a, b) => M.ESTADOS.indexOf(a.estado) - M.ESTADOS.indexOf(b.estado) || (a.entrega || '9').localeCompare(b.entrega || '9'));
    return `${cabeza('Proyectos', '<button class="btn fuerte" data-ficha="proyecto">Nuevo proyecto</button>')}
      ${db.proyectos.length ? `<div class="filtros">${buscador('Buscar proyecto o cliente')}</div>` : ''}
      ${M.ESTADOS.map((s) => { const g = l.filter((p) => p.estado === s); return g.length ? `<section><h2>${s} <small>${g.length}</small></h2><ul class="lista">${g.map(filaProyecto).join('')}</ul></section>` : ''; }).join('')
      || (db.proyectos.length ? nada('Sin resultados', 'Prueba con otro nombre.') : nada('Todavía no hay proyectos', 'Al crear uno puedes dejar listos sus cobros.'))}`;
  },
  cobros() {
    const l = db.cobros.filter((c) => (filtro === 'Todos' || (filtro === 'Pagados') === !!c.pagado) && coincide(c.concepto, cliente(c.clienteId).nombre))
      .sort((a, b) => (filtro === 'Pagados' ? b.pagado.localeCompare(a.pagado) : (!!a.pagado - !!b.pagado) || a.vence.localeCompare(b.vence)));
    return `${cabeza('Cobros', '<button class="btn fuerte" data-ficha="cobro">Nuevo cobro</button>')}
      <div class="filtros">${buscador('Buscar cobro o cliente')}<div class="segmentos">${['Pendientes', 'Pagados', 'Todos'].map((f) => `<button data-filtro="${f}" aria-pressed="${f === filtro}">${f}</button>`).join('')}</div></div>
      ${l.length ? `<p class="total">${plural(l.length, 'cobro', 'cobros')} · ${M.pesos(l.reduce((t, c) => t + c.valor, 0))}</p><ul class="lista">${l.map(filaCobro).join('')}</ul>` : nada('Nada en esta lista', 'Cambia el filtro o crea un cobro.')}`;
  },
  ajustes() {
    const t = (k, n) => `<label>${n}<input data-dinero name="${k}" inputmode="numeric" value="${M.pesos(db.tarifas[k])}"></label>`;
    return `${cabeza('Ajustes')}
      <section class="bloque"><h2>Tarifas</h2><p>Se proponen al crear un proyecto. Puedes cambiar el valor en cada caso.</p>
        <form id="tarifas" class="campos">${t('unico', 'Pago único')}${t('mensual', 'Mensualidad')}${t('dominio', 'Dominio')}${t('qr', 'QR impreso')}<button class="btn fuerte">Guardar tarifas</button></form></section>
      <section class="bloque"><h2>Copia de seguridad</h2>
        <p>${db.ultimaCopia ? `Última copia: ${M.fechaLarga(db.ultimaCopia)}.` : 'Todavía no has descargado una copia.'} Tus datos no salen de este navegador; la copia es la única forma de recuperarlos o pasarlos a otro equipo. Contiene datos de tus clientes: no la subas a GitHub.</p>
        <div class="fila-btn"><button class="btn fuerte" data-copia>Descargar copia</button><label class="btn">Restaurar copia<input id="archivo" type="file" accept="application/json,.json"></label></div></section>
      ${DEMO ? '' : '<section class="bloque"><h2>Mostrarlo a otra persona</h2><p>Abre el panel con negocios inventados, sin enseñar los tuyos.</p><a class="btn" href="?demo=1">Abrir con datos de ejemplo</a></section>'}`;
  },
};

const actual = () => (vistas[location.hash.slice(1)] ? location.hash.slice(1) : 'resumen');
function pintar() {
  const v = actual();
  $('#vista').innerHTML = (danado ? '<p class="aviso">No se pudieron leer los datos guardados. Se apartó una copia intacta; restaura tu última copia desde Ajustes.</p>' : '') + vistas[v]();
  document.querySelectorAll('[data-ir]').forEach((b) => (b.dataset.ir === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
}

// ---------- Fichas ----------
const opciones = (l, sel) => l.map((x) => `<option value="${e(x.id)}" ${x.id === sel ? 'selected' : ''}>${e(x.nombre)}</option>`).join('');
const campo = (n, et, v = '', extra = '') => `<label>${et}<input name="${n}" value="${e(v)}" ${extra}></label>`;
const ordenados = () => [...db.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

const fichas = {
  cliente(c = {}) {
    return [c.id ? 'Editar cliente' : 'Nuevo cliente', `
      ${campo('nombre', 'Negocio', c.nombre, 'required maxlength="80"')}${campo('contacto', 'Persona de contacto', c.contacto)}
      ${campo('whatsapp', 'WhatsApp', c.whatsapp, 'inputmode="tel" placeholder="300 123 4567"')}
      ${campo('tipo', 'Tipo de negocio', c.tipo, 'list="tipos"')}${campo('municipio', 'Municipio', c.municipio, 'list="municipios"')}
      <datalist id="tipos"><option>Restaurante<option>Comida rápida<option>Café<option>Barbería</datalist>
      <datalist id="municipios"><option>La Estrella<option>Sabaneta<option>Itagüí<option>Envigado<option>Girardota<option>Caldas</datalist>
      <label class="ancho">Notas<textarea name="notas" rows="3">${e(c.notas)}</textarea></label>`];
  },
  proyecto(p = {}) {
    return [p.id ? 'Editar proyecto' : 'Nuevo proyecto', `
      <label>Cliente<select name="clienteId" required ${p.id ? 'disabled' : ''}>${opciones(ordenados(), p.clienteId)}</select></label>
      ${campo('nombre', 'Proyecto', p.nombre ?? 'Menú digital', 'required maxlength="80"')}
      <label>Estado<select name="estado">${M.ESTADOS.map((s) => `<option ${s === p.estado ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      ${campo('entrega', 'Fecha de entrega', p.entrega ?? M.sumarDias(M.hoy(), 3), 'type="date"')}
      <label class="ancho">Enlace<input name="enlace" type="url" value="${e(p.enlace)}" placeholder="https://"></label>
      ${p.id ? '' : `<fieldset class="ancho"><legend>Cobros</legend><div class="campos">
        <label>Forma de cobro<select name="modo"><option value="unico">Pago único</option><option value="mensual">Mensualidad</option><option value="no">Sin cobro por ahora</option></select></label>
        ${campo('valor', 'Valor', M.pesos(db.tarifas.unico), 'data-dinero inputmode="numeric"')}
        ${campo('vence', 'Vence', M.sumarDias(M.hoy(), 3), 'type="date" required')}
        <div class="checks"><label><input type="checkbox" name="dominio"> Dominio ${M.pesos(db.tarifas.dominio)}</label><label><input type="checkbox" name="qr"> QR impreso ${M.pesos(db.tarifas.qr)}</label></div></div></fieldset>`}`];
  },
  cobro(c = {}) {
    const cid = c.clienteId || ordenados()[0]?.id;
    return [c.id ? 'Editar cobro' : 'Nuevo cobro', `
      <label>Cliente<select name="clienteId" required>${opciones(ordenados(), cid)}</select></label>
      <label>Proyecto<select name="proyectoId"><option value="">Sin proyecto</option>${opciones(db.proyectos.filter((p) => p.clienteId === cid), c.proyectoId)}</select></label>
      ${campo('concepto', 'Concepto', c.concepto, 'required maxlength="100"')}${campo('valor', 'Valor', c.valor ? M.pesos(c.valor) : '', 'required data-dinero inputmode="numeric" placeholder="$0"')}
      ${campo('vence', 'Vence', c.vence || M.hoy(), 'type="date" required')}
      ${c.pagado ? campo('pagado', 'Fecha de pago', c.pagado, 'type="date" required') : `<div class="checks"><label><input type="checkbox" name="mensual" ${c.mensual ? 'checked' : ''}> Se repite cada mes</label></div>`}`];
  },
};
const TABLA = { cliente: 'clientes', proyecto: 'proyectos', cobro: 'cobros' };

function abrir(tipo, id, previo = {}) {
  if (tipo !== 'cliente' && !db.clientes.length) { toast('Primero agrega un cliente.'); tipo = 'cliente'; }
  const item = id ? db[TABLA[tipo]].find((x) => x.id === id) : previo;
  if (!item) return;
  const [titulo, html] = fichas[tipo](item);
  const d = $('#ficha');
  d.innerHTML = `<form novalidate><h2 id="ficha-tit">${titulo}</h2><div class="campos">${html}</div><p class="error" role="alert"></p>
    <div class="pie">${id ? '<button type="button" class="borrar">Eliminar</button>' : ''}<button type="button" class="btn cerrar">Cancelar</button><button class="btn fuerte">Guardar</button></div></form>`;
  const f = $('form', d);
  $('.cerrar', d).onclick = () => d.close();
  if (id) $('.borrar', d).onclick = () => { d.close(); eliminar(tipo, id); };
  f.onsubmit = (ev) => { ev.preventDefault(); enviar(tipo, id, f); };
  if (f.modo) f.modo.onchange = () => { f.valor.value = M.pesos(db.tarifas[f.modo.value] || 0); f.valor.disabled = f.modo.value === 'no'; };
  if (tipo === 'cobro') f.clienteId.onchange = () => { f.proyectoId.innerHTML = `<option value="">Sin proyecto</option>${opciones(db.proyectos.filter((p) => p.clienteId === f.clienteId.value))}`; };
  d.showModal();
}
function enviar(tipo, id, f) {
  const x = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, v.trim()]));
  const falla = (campoMalo, texto) => { $('.error', f).textContent = texto; f[campoMalo].focus(); };
  if (tipo !== 'cobro' && !x.nombre) return falla('nombre', tipo === 'cliente' ? 'Escribe el nombre del negocio.' : 'Escribe el nombre del proyecto.');
  if (tipo === 'cliente' && x.whatsapp && !M.telefono(x.whatsapp)) return falla('whatsapp', 'Revisa el WhatsApp: 10 dígitos en Colombia, o con el código del país.');
  if (tipo === 'proyecto' && x.enlace && !url(x.enlace)) return falla('enlace', 'El enlace debe empezar por https://');
  if (tipo === 'cobro' && !x.concepto) return falla('concepto', 'Escribe qué estás cobrando.');
  if (f.vence && !M.esFecha(x.vence)) return falla('vence', 'Elige la fecha en que vence.');
  if (f.pagado && !M.esFecha(x.pagado)) return falla('pagado', 'Elige la fecha de pago.');
  if (f.valor && x.modo !== 'no' && !M.aPesos(x.valor)) return falla('valor', 'Escribe un valor mayor que cero.');
  $('#ficha').close();
  cambiar(() => {
    let it = id && db[TABLA[tipo]].find((y) => y.id === id);
    if (tipo === 'cobro') {
      x.valor = M.aPesos(x.valor); x.dia = it && it.vence === x.vence ? it.dia : Number(x.vence.slice(8));
      if (!f.pagado) x.mensual = f.mensual.checked;
    }
    const { modo, valor, vence, dominio, qr, ...pr } = x;
    const datos = tipo === 'proyecto' ? pr : x;
    if (it) Object.assign(it, datos);
    else { it = { id: M.nuevoId(), ...(tipo === 'cobro' ? { pagado: null, siguiente: null } : {}), ...datos }; db[TABLA[tipo]].push(it); }
    if (tipo === 'proyecto' && !id) db.cobros.push(...M.cobrosDeProyecto(it, { modo, valor: M.aPesos(valor), vence, dominio: !!dominio, qr: !!qr }, db.tarifas));
  }, id ? 'Cambios guardados.' : { cliente: 'Cliente agregado.', proyecto: 'Proyecto creado.', cobro: 'Cobro creado.' }[tipo]);
}
function eliminar(tipo, id) {
  const arrastra = tipo === 'cliente' ? db.cobros.filter((c) => c.clienteId === id).length + db.proyectos.filter((p) => p.clienteId === id).length : 0;
  cambiar(() => {
    db[TABLA[tipo]] = db[TABLA[tipo]].filter((x) => x.id !== id);
    if (tipo === 'cliente') { db.proyectos = db.proyectos.filter((p) => p.clienteId !== id); db.cobros = db.cobros.filter((c) => c.clienteId !== id); }
    if (tipo === 'proyecto') db.cobros.forEach((c) => { if (c.proyectoId === id) c.proyectoId = ''; });
  }, { cliente: arrastra ? 'Cliente eliminado con sus proyectos y cobros.' : 'Cliente eliminado.', proyecto: 'Proyecto eliminado. Sus cobros se conservan.', cobro: 'Cobro eliminado.' }[tipo]);
}

function copia() {
  if (!DEMO) { db.ultimaCopia = M.hoy(); guardar(); }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
  a.download = `panel-jc-copia-${M.hoy()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  pintar(); toast('Copia descargada.');
}

// ---------- Eventos ----------
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.ir) { buscar = ''; location.hash = d.ir; }
  else if (d.ficha) abrir(d.ficha, d.id, d.cliente ? { clienteId: d.cliente } : {});
  else if (d.pagar) { const c = db.cobros.find((x) => x.id === d.pagar); if (c) cambiar(() => M.pagar(db, d.pagar), c.mensual ? 'Pago registrado. El próximo mes quedó programado.' : 'Pago registrado.'); }
  else if (d.anular) cambiar(() => M.anularPago(db, d.anular), 'Pago anulado.');
  else if (d.filtro) { filtro = d.filtro; pintar(); }
  else if ('copia' in d) copia();
});
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'buscar') { buscar = t.value; const p = t.selectionStart; pintar(); const n = $('#buscar'); n.focus(); n.setSelectionRange(p, p); }
  if ('dinero' in t.dataset) t.value = M.aPesos(t.value) ? M.pesos(M.aPesos(t.value)) : '';
});
document.addEventListener('change', async (ev) => {
  const t = ev.target;
  if (t.dataset.estado) { const p = proyecto(t.dataset.estado); cambiar(() => { p.estado = t.value; }, `${p.nombre}: ${t.value}.`); }
  if (t.id === 'archivo' && t.files[0]) {
    try {
      const n = M.validar(JSON.parse(await t.files[0].text()));
      cambiar(() => { db = n; danado = false; }, `Copia restaurada: ${plural(n.clientes.length, 'cliente', 'clientes')} y ${plural(n.cobros.length, 'cobro', 'cobros')}. Reemplazó lo que había.`);
    } catch { toast('Ese archivo no es una copia de este panel. No se cambió nada.'); }
    t.value = '';
  }
});
document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'tarifas') return;
  ev.preventDefault();
  const f = new FormData(ev.target);
  cambiar(() => { for (const k of Object.keys(M.TARIFAS)) db.tarifas[k] = M.aPesos(f.get(k)); }, 'Tarifas guardadas.');
});
addEventListener('hashchange', () => { pintar(); scrollTo(0, 0); $('#vista').focus({ preventScroll: true }); });
// Si el panel está abierto en otra pestaña, se mantiene al día.
addEventListener('storage', (ev) => { if (ev.key === CLAVE && !DEMO) { cargar(); pintar(); } });

$('#demo').hidden = !DEMO;
cargar(); pintar();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('service-worker.js').catch(() => {});
