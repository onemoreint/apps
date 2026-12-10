// Cotizador Drywall — pantalla. Todo el cálculo vive en motor.js; aquí solo se
// capturan datos, se guardan en el dispositivo y se muestra el resultado.

import { CATALOGO, CIUDADES, FACTORES, GRUPOS, MASILLADO, FUENTE, CUADRILLA } from './precios.js';
import { cotizar, rangoUnitario, precioUnitario, cop, cantidadTxt, pctTxt } from './motor.js';

const CLAVE = 'cotizador-drywall.v1';
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const item = (id) => CATALOGO.find((c) => c.id === id);
const ciudadDe = (id) => CIUDADES.find((c) => c.id === id) || CIUDADES[0];

const DEFECTOS = {
  negocio: '', responsable: '', tel: '', correo: '', nit: '', ciudadId: 'medellin',
  incluye: 'Mano de obra de montaje según las partidas descritas.\nLimpieza básica del área al terminar.',
  noincluye: 'Materiales (placas, perfiles, tornillería, cinta, masilla y pintura), salvo los que aparezcan en "Otros cargos".\nTrabajos eléctricos e instalación de luminarias.\nAndamios especiales si la altura los requiere.',
  pago: '50% de anticipo al iniciar y 50% al entregar.',
  validez: 15,
};

// ---------- Almacenamiento (en el dispositivo; puede fallar en modo privado) ----------
function leer() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (d && typeof d === 'object') return d;
  } catch { /* sin almacenamiento */ }
  return null;
}
let db = Object.assign({ negocio: { ...DEFECTOS }, consecutivo: 0, guardadas: [], borrador: null, avisoCerrado: false }, leer() || {});
db.negocio = Object.assign({ ...DEFECTOS }, db.negocio);
function guardarDb() {
  try { localStorage.setItem(CLAVE, JSON.stringify(db)); } catch { /* sin almacenamiento */ }
}

// ---------- Modelo de la cotización en edición ----------
function nuevaPartida(grupo) {
  const primero = CATALOGO.find((c) => c.grupo === grupo && (grupo !== 'muro' || c.id === 'muro-2-caras')) || CATALOGO.find((c) => c.grupo === grupo);
  return {
    id: uid(), itemId: primero.id, cantidad: '', detalle: '', precioManual: '',
    medidas: false, largo: '', alto: '', descontar: '',
    masillado: grupo !== 'pintura', pinturaId: '', pinturaCaras: primero.caras || 1, pinturaPrecioManual: '',
  };
}
function nuevaCot() {
  const n = db.negocio;
  const factores = {};
  FACTORES.forEach((f) => { factores[f.id] = { on: false, pct: Math.round(((f.min + f.max) / 2) * 100) }; });
  return {
    id: uid(), numero: null, fecha: new Date().toISOString().slice(0, 10),
    cliente: { nombre: '', tel: '', obra: '' },
    ciudadId: n.ciudadId, nivel: 0.5, masilladoPct: Math.round(MASILLADO.defecto * 100),
    partidas: [nuevaPartida('muro')], factores, otros: [],
    incluye: n.incluye, noincluye: n.noincluye, pago: n.pago, validez: n.validez,
  };
}
let cot = db.borrador || nuevaCot();

function paraMotor(c) {
  const factores = {};
  for (const [id, f] of Object.entries(c.factores || {})) if (f.on) factores[id] = (Number(f.pct) || 0) / 100;
  return {
    ciudadId: c.ciudadId, nivel: c.nivel, masilladoPct: (Number(c.masilladoPct) || 0) / 100,
    partidas: c.partidas, factores, otros: c.otros,
  };
}

let guardarBorradorT;
function guardarBorrador() {
  clearTimeout(guardarBorradorT);
  guardarBorradorT = setTimeout(() => { db.borrador = cot; guardarDb(); }, 250);
}

// ---------- Utilidades de pantalla ----------
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('ver');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('ver'), 2600);
}
function irA(vista) {
  $$('.vista').forEach((v) => v.classList.toggle('activa', v.id === 'v-' + vista));
  $$('.pestanas button').forEach((b) => b.classList.toggle('activa', b.dataset.ir === vista || (vista === 'vista' && b.dataset.ir === 'cotizar')));
  if (vista === 'historial') pintarGuardadas();
  if (vista === 'ajustes') pintarAjustes();
  window.scrollTo({ top: 0 });
}
function opcionesCiudad(sel, valor) {
  sel.innerHTML = CIUDADES.map((c) => `<option value="${c.id}"${c.id === valor ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
}
const nombreNivel = (n) => (n <= 0.15 ? 'Económico' : n >= 0.85 ? 'Alto' : Math.abs(n - 0.5) <= 0.1 ? 'Promedio' : n < 0.5 ? 'Entre económico y promedio' : 'Entre promedio y alto');

// ---------- Formulario ----------
function pintarFormulario() {
  $('#num-cot').textContent = cot.numero ? cot.numero : 'Nueva';
  $('#c-nombre').value = cot.cliente.nombre;
  $('#c-tel').value = cot.cliente.tel;
  $('#c-obra').value = cot.cliente.obra;
  opcionesCiudad($('#ciudad'), cot.ciudadId);
  $('#masillado').value = cot.masilladoPct;
  $('#nivel').value = cot.nivel;
  $('#incluye').value = cot.incluye;
  $('#noincluye').value = cot.noincluye;
  $('#pago').value = cot.pago;
  $('#validez').value = cot.validez;
  $('#aviso-precios').hidden = !!db.avisoCerrado;
  pintarPartidas();
  pintarFactores();
  pintarOtros();
  recalcular();
}

function opcionesItem(grupo, valor) {
  return CATALOGO.filter((c) => c.grupo === grupo)
    .map((c) => `<option value="${c.id}"${c.id === valor ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
}

function htmlPartida(p, i) {
  const it = item(p.itemId);
  const g = it.grupo;
  const unidad = it.unidad;
  const conMedidas = unidad === 'm²';
  const etiquetaAlto = g === 'cielo' ? 'Ancho (m)' : 'Alto (m)';
  const pinturas = CATALOGO.filter((c) => c.grupo === 'pintura');
  return `
  <div class="partida" data-id="${p.id}">
    <div class="p-cab">
      <span class="p-num">${i + 1}</span>
      <span class="p-grupo">${esc(GRUPOS[g])}</span>
      <button class="x" data-quitar="${p.id}" aria-label="Quitar partida ${i + 1}">×</button>
    </div>
    <label>Tipo<select data-campo="itemId">${opcionesItem(g, p.itemId)}</select></label>
    <small class="incluye">${esc(it.incluye)}</small>
    <div class="p-fila">
      <label>Cantidad (${unidad})<input data-campo="cantidad" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.cantidad)}" placeholder="0"${p.medidas && conMedidas ? ' readonly' : ''}></label>
      <label>Detalle (opcional)<input data-campo="detalle" value="${esc(p.detalle)}" placeholder="${g === 'especial' ? 'Ej.: cenefa sala-comedor' : 'Ej.: alcoba principal'}"></label>
    </div>
    ${conMedidas ? `
    <label class="check"><input type="checkbox" data-campo="medidas"${p.medidas ? ' checked' : ''}> Calcular por medidas</label>
    <div class="p-medidas"${p.medidas ? '' : ' hidden'}>
      <label>Largo (m)<input data-campo="largo" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.largo)}"></label>
      <span>×</span>
      <label>${etiquetaAlto}<input data-campo="alto" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.alto)}"></label>
      <span>−</span>
      <label>Vanos (m²)<input data-campo="descontar" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(p.descontar)}" title="Puertas y ventanas que no llevan placa"></label>
    </div>
    ${g === 'muro' ? '<small class="pista">El muro se mide largo × alto una sola vez, aunque lleve placa por ambos lados.</small>' : ''}` : ''}
    <div class="p-precio">
      <div><small>Precio sugerido</small><b data-sug></b><small data-rango></small></div>
      <label>Su precio por ${unidad} (opcional)<input data-campo="precioManual" inputmode="numeric" value="${esc(p.precioManual)}" placeholder="Usar el sugerido"></label>
    </div>
    ${g !== 'pintura' ? `<label class="check"><input type="checkbox" data-campo="masillado"${p.masillado ? ' checked' : ''}> Encintado, masillado y lijado (listo para pintar)</label>` : ''}
    ${g === 'muro' || g === 'cielo' ? `
    <div class="p-fila">
      <label>Pintura o textura<select data-campo="pinturaId"><option value="">Sin pintura</option>${pinturas.map((c) => `<option value="${c.id}"${c.id === p.pinturaId ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
      ${it.caras === 2 && p.pinturaId ? `<label>Caras a pintar<select data-campo="pinturaCaras"><option value="1"${Number(p.pinturaCaras) === 1 ? ' selected' : ''}>1 cara</option><option value="2"${Number(p.pinturaCaras) === 2 ? ' selected' : ''}>2 caras</option></select></label>` : ''}
      ${p.pinturaId ? `<label>Su precio pintura por m² (opcional)<input data-campo="pinturaPrecioManual" inputmode="numeric" value="${esc(p.pinturaPrecioManual)}" placeholder="Usar el sugerido"></label>` : ''}
    </div>` : ''}
    <div class="p-total"><span data-desg></span><b data-tot>$0</b></div>
  </div>`;
}

function pintarPartidas() {
  const cont = $('#partidas');
  cont.innerHTML = cot.partidas.length
    ? cot.partidas.map(htmlPartida).join('')
    : '<p class="vacio">Aún no hay partidas. Agregue un muro, un cielo raso o un elemento.</p>';
}

function pintarFactores() {
  $('#factores').innerHTML = FACTORES.map((f) => {
    const v = cot.factores[f.id] || { on: false, pct: Math.round(((f.min + f.max) / 2) * 100) };
    return `<div class="factor" data-factor="${f.id}">
      <label class="check"><input type="checkbox" data-f="on"${v.on ? ' checked' : ''}> <span><b>${esc(f.nombre)}</b><small>${esc(f.detalle)} · guía: +${pctTxt(f.min)} a ${pctTxt(f.max)}</small></span></label>
      <div class="con-sufijo mini"><input data-f="pct" type="number" min="0" max="100" step="1" value="${esc(v.pct)}" aria-label="Porcentaje ${esc(f.nombre)}"${v.on ? '' : ' disabled'}><span>%</span></div>
      <b class="f-valor" data-fval></b>
    </div>`;
  }).join('');
}

function pintarOtros() {
  $('#otros').innerHTML = cot.otros.map((o, i) => `
    <div class="otro" data-otro="${i}">
      <input data-o="concepto" value="${esc(o.concepto)}" placeholder="Concepto (ej.: materiales)" aria-label="Concepto">
      <input data-o="valor" value="${esc(o.valor)}" inputmode="numeric" placeholder="$ valor" aria-label="Valor">
      <button class="x" data-quitar-otro="${i}" aria-label="Quitar cargo">×</button>
    </div>`).join('');
}

function recalcular() {
  const c = ciudadDe(cot.ciudadId);
  const r = cotizar(paraMotor(cot));
  const porId = new Map(r.lineas.map((l) => [l.partidaId, l]));

  for (const p of cot.partidas) {
    const el = $(`.partida[data-id="${p.id}"]`);
    if (!el) continue;
    const it = item(p.itemId);
    const rango = rangoUnitario(it, c);
    $('[data-sug]', el).textContent = `${cop(precioUnitario(it, c, cot.nivel))} / ${it.unidad}`;
    $('[data-rango]', el).textContent = `Rango en ${c.id === 'general' ? 'la tabla general' : c.nombre}: ${cop(rango.min)} – ${cop(rango.max)}`;
    const l = porId.get(p.id);
    $('[data-tot]', el).textContent = cop(l ? l.total : 0);
    const partes = [];
    if (l) {
      partes.push(`Montaje ${cop(l.montaje)}`);
      if (l.masillado) partes.push(`masillado ${cop(l.masillado.valor)}`);
      if (l.pintura) partes.push(`pintura ${cantidadTxt(l.pintura.area)} m² ${cop(l.pintura.valor)}`);
    } else {
      partes.push('Escriba la cantidad');
    }
    $('[data-desg]', el).textContent = partes.join(' · ');
  }

  for (const f of FACTORES) {
    const el = $(`[data-factor="${f.id}"] [data-fval]`);
    const a = r.ajustes.find((x) => x.id === f.id);
    if (el) el.textContent = a ? '+' + cop(a.valor) : '';
  }

  $('#nivel-txt').textContent = `${nombreNivel(cot.nivel)} · muro 2 caras en ${c.id === 'general' ? 'tabla general' : c.nombre}: ${cop(precioUnitario(item('muro-2-caras'), c, cot.nivel))}/m²`;
  $$('.segmentos button').forEach((b) => b.setAttribute('aria-checked', String(Math.abs(Number(b.dataset.nivel) - cot.nivel) < 0.01)));
  $$('.segmentos button').forEach((b) => b.classList.toggle('activa', Math.abs(Number(b.dataset.nivel) - cot.nivel) < 0.01));

  $('#total').textContent = cop(r.total);
  const det = [];
  if (r.lineas.length) det.push(`${r.lineas.length} partida${r.lineas.length > 1 ? 's' : ''}`);
  if (r.tiempo.diasMax > 0) det.push(`montaje ${r.tiempo.diasMin === r.tiempo.diasMax ? r.tiempo.diasMax : r.tiempo.diasMin + '–' + r.tiempo.diasMax} día${r.tiempo.diasMax > 1 ? 's' : ''}`);
  $('#total-det').textContent = det.join(' · ');
  guardarBorrador();
  return r;
}

function aplicarMedidas(p) {
  const l = Number(p.largo), a = Number(p.alto), d = Number(p.descontar) || 0;
  if (l > 0 && a > 0) p.cantidad = String(Math.max(0, Math.round((l * a - d) * 100) / 100));
}

// ---------- Eventos del formulario ----------
const vCot = $('#v-cotizar');

vCot.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'c-nombre') cot.cliente.nombre = t.value;
  else if (t.id === 'c-tel') cot.cliente.tel = t.value;
  else if (t.id === 'c-obra') cot.cliente.obra = t.value;
  else if (t.id === 'masillado') cot.masilladoPct = t.value;
  else if (t.id === 'nivel') cot.nivel = Number(t.value);
  else if (['incluye', 'noincluye', 'pago', 'validez'].includes(t.id)) cot[t.id] = t.value;
  else if (t.dataset.campo) {
    const p = cot.partidas.find((x) => x.id === t.closest('.partida').dataset.id);
    if (!p || t.type === 'checkbox' || t.tagName === 'SELECT') return;
    p[t.dataset.campo] = t.value;
    if (['largo', 'alto', 'descontar'].includes(t.dataset.campo)) {
      aplicarMedidas(p);
      $('[data-campo="cantidad"]', t.closest('.partida')).value = p.cantidad;
    }
  } else if (t.dataset.f === 'pct') {
    cot.factores[t.closest('[data-factor]').dataset.factor].pct = t.value;
  } else if (t.dataset.o) {
    cot.otros[Number(t.closest('[data-otro]').dataset.otro)][t.dataset.o] = t.value;
  } else return;
  recalcular();
});

vCot.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'ciudad') { cot.ciudadId = t.value; recalcular(); return; }
  if (t.dataset.campo && t.closest('.partida')) {
    const p = cot.partidas.find((x) => x.id === t.closest('.partida').dataset.id);
    if (!p) return;
    if (t.type === 'checkbox') {
      p[t.dataset.campo] = t.checked;
      if (t.dataset.campo === 'medidas') { if (t.checked) aplicarMedidas(p); pintarPartidas(); }
    } else if (t.tagName === 'SELECT') {
      p[t.dataset.campo] = t.value;
      if (t.dataset.campo === 'itemId') {
        const it = item(t.value);
        p.pinturaCaras = Math.min(Number(p.pinturaCaras) || 1, it.caras || 1);
        if (it.caras === 2 && !p.pinturaId) p.pinturaCaras = 2;
      }
      pintarPartidas();
    }
    recalcular();
    return;
  }
  if (t.dataset.f === 'on') {
    const id = t.closest('[data-factor]').dataset.factor;
    cot.factores[id].on = t.checked;
    $(`[data-factor="${id}"] [data-f="pct"]`).disabled = !t.checked;
    recalcular();
  }
});

vCot.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.agregar) {
    cot.partidas.push(nuevaPartida(b.dataset.agregar));
    pintarPartidas();
    recalcular();
    const ultima = $$('.partida').pop();
    ultima?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => $('[data-campo="cantidad"]', ultima)?.focus({ preventScroll: true }), 300);
  } else if (b.dataset.quitar) {
    cot.partidas = cot.partidas.filter((p) => p.id !== b.dataset.quitar);
    pintarPartidas();
    recalcular();
  } else if (b.dataset.nivel) {
    cot.nivel = Number(b.dataset.nivel);
    $('#nivel').value = cot.nivel;
    recalcular();
  } else if (b.dataset.quitarOtro) {
    cot.otros.splice(Number(b.dataset.quitarOtro), 1);
    pintarOtros();
    recalcular();
  } else if (b.dataset.accion === 'agregar-otro') {
    cot.otros.push({ concepto: '', valor: '' });
    pintarOtros();
    $$('#otros [data-o="concepto"]').pop()?.focus();
  }
});

// ---------- Guardar, ver y compartir ----------
function asignarNumero() {
  if (!cot.numero) {
    db.consecutivo = (db.consecutivo || 0) + 1;
    cot.numero = 'COT-' + String(db.consecutivo).padStart(4, '0');
  }
}
function guardarCot(silencioso) {
  const r = cotizar(paraMotor(cot));
  if (!r.lineas.length) { if (!silencioso) toast('Agregue al menos una partida con cantidad.'); return false; }
  asignarNumero();
  const copia = JSON.parse(JSON.stringify(cot));
  const resumen = { id: cot.id, numero: cot.numero, fecha: cot.fecha, cliente: cot.cliente.nombre, obra: cot.cliente.obra, total: r.total, actualizada: new Date().toISOString(), datos: copia };
  const i = db.guardadas.findIndex((g) => g.id === cot.id);
  if (i >= 0) db.guardadas[i] = resumen; else db.guardadas.unshift(resumen);
  db.borrador = cot;
  guardarDb();
  $('#num-cot').textContent = cot.numero;
  if (!silencioso) toast(`Cotización ${cot.numero} guardada`);
  return true;
}

function fechaLarga(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}
function sumarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(a, m - 1, d + (Number(dias) || 0));
  return f.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}
const lineasTexto = (txt) => String(txt || '').split('\n').map((s) => s.trim()).filter(Boolean);
const descripcion = (l) => l.item.nombre + (l.detalle ? ` — ${l.detalle}` : '');
const tiempoTxt = (t) => (t.diasMax > 0 ? `${t.diasMin === t.diasMax ? t.diasMax : `${t.diasMin} a ${t.diasMax}`} día${t.diasMax > 1 ? 's' : ''} hábiles de montaje (cuadrilla de ${t.cuadrilla})` : '');

function pintarDocumento() {
  const r = cotizar(paraMotor(cot));
  const n = db.negocio;
  const filas = [];
  r.lineas.forEach((l, i) => {
    filas.push(`<tr><td>${i + 1}</td><td>${esc(descripcion(l))}<small>${esc(l.item.incluye)}</small></td><td class="num">${cantidadTxt(l.cantidad)} ${l.unidad}</td><td class="num">${cop(l.precioUnitario)}</td><td class="num">${cop(l.montaje)}</td></tr>`);
    if (l.masillado) filas.push(`<tr class="subfila"><td></td><td>Encintado, masillado y lijado (${pctTxt(l.masillado.pct)} del montaje)</td><td class="num">—</td><td class="num">—</td><td class="num">${cop(l.masillado.valor)}</td></tr>`);
    if (l.pintura) filas.push(`<tr class="subfila"><td></td><td>${esc(l.pintura.item.nombre)}${l.pintura.caras > 1 ? ' (2 caras)' : ''}</td><td class="num">${cantidadTxt(l.pintura.area)} m²</td><td class="num">${cop(l.pintura.precioUnitario)}</td><td class="num">${cop(l.pintura.valor)}</td></tr>`);
  });
  const tiempo = tiempoTxt(r.tiempo);
  $('#documento').innerHTML = `
    <header class="doc-cab">
      <div>
        <h1>${esc(n.negocio || 'Su negocio')}</h1>
        <p>${[n.responsable, n.nit ? 'NIT/C.C. ' + n.nit : '', n.tel, n.correo].filter(Boolean).map(esc).join(' · ') || '<span class="no-imprimir falta">Complete sus datos en «Mi negocio»</span>'}</p>
      </div>
      <div class="doc-num">
        <span>COTIZACIÓN</span>
        <strong>${esc(cot.numero)}</strong>
        <small>${fechaLarga(cot.fecha)}</small>
      </div>
    </header>
    <section class="doc-cliente">
      <div><small>Cliente</small><b>${esc(cot.cliente.nombre || '—')}</b></div>
      <div><small>Obra</small><b>${esc(cot.cliente.obra || '—')}</b></div>
      <div><small>Ciudad</small><b>${esc(r.ciudad.id === 'general' ? '—' : r.ciudad.nombre)}</b></div>
    </section>
    <p class="doc-intro">Mano de obra para la instalación de sistema liviano en seco (drywall), medida por metro cuadrado (m²) y metro lineal (ml):</p>
    <table class="doc-tabla">
      <thead><tr><th>#</th><th>Descripción</th><th class="num">Cantidad</th><th class="num">Vr. unitario</th><th class="num">Total</th></tr></thead>
      <tbody>${filas.join('')}</tbody>
    </table>
    <table class="doc-totales">
      <tr><td>Subtotal partidas</td><td class="num">${cop(r.subtotal)}</td></tr>
      ${r.ajustes.map((a) => `<tr><td>${esc(a.nombre)} (+${pctTxt(a.pct)})</td><td class="num">${cop(a.valor)}</td></tr>`).join('')}
      ${r.otros.map((o) => `<tr><td>${esc(o.concepto)}</td><td class="num">${cop(o.valor)}</td></tr>`).join('')}
      <tr class="gran"><td>TOTAL</td><td class="num">${cop(r.total)}</td></tr>
    </table>
    <div class="doc-condiciones">
      ${tiempo ? `<p><b>Tiempo estimado:</b> ${esc(tiempo)}${r.tiempo.sinRendimiento.length ? ', más el tiempo de las partidas con diseño' : ''}. Los acabados se programan aparte.</p>` : ''}
      ${lineasTexto(cot.incluye).length ? `<div><b>Incluye</b><ul>${lineasTexto(cot.incluye).map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      ${lineasTexto(cot.noincluye).length ? `<div><b>No incluye</b><ul>${lineasTexto(cot.noincluye).map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      ${cot.pago ? `<p><b>Forma de pago:</b> ${esc(cot.pago)}</p>` : ''}
      <p><b>Validez:</b> ${esc(cot.validez)} días, hasta el ${sumarDias(cot.fecha, cot.validez)}. Las cantidades se confirman con la medición final en obra.</p>
    </div>
    <footer class="doc-firmas">
      <div><span></span>${esc(n.responsable || n.negocio || 'Contratista')}</div>
      <div><span></span>Acepto · ${esc(cot.cliente.nombre || 'Cliente')}</div>
    </footer>
    <p class="doc-pie">Valores en pesos colombianos (COP).</p>`;
  return r;
}

function textoWhatsApp() {
  const r = cotizar(paraMotor(cot));
  const n = db.negocio;
  const L = [];
  L.push(`*Cotización ${cot.numero}*${n.negocio ? ' · ' + n.negocio : ''}`);
  if (cot.cliente.nombre) L.push(`Cliente: ${cot.cliente.nombre}`);
  if (cot.cliente.obra) L.push(`Obra: ${cot.cliente.obra}`);
  L.push('');
  r.lineas.forEach((l) => {
    L.push(`• ${descripcion(l)}: ${cantidadTxt(l.cantidad)} ${l.unidad} × ${cop(l.precioUnitario)} = ${cop(l.montaje)}`);
    if (l.masillado) L.push(`   + Masillado y lijado: ${cop(l.masillado.valor)}`);
    if (l.pintura) L.push(`   + ${l.pintura.item.nombre}: ${cantidadTxt(l.pintura.area)} m² = ${cop(l.pintura.valor)}`);
  });
  r.ajustes.forEach((a) => L.push(`• ${a.nombre} (+${pctTxt(a.pct)}): ${cop(a.valor)}`));
  r.otros.forEach((o) => L.push(`• ${o.concepto}: ${cop(o.valor)}`));
  L.push('', `*TOTAL: ${cop(r.total)}*`);
  const t = tiempoTxt(r.tiempo);
  if (t) L.push(`Tiempo estimado: ${t}.`);
  if (lineasTexto(cot.noincluye).length) L.push('', 'No incluye: ' + lineasTexto(cot.noincluye).join('; '));
  if (cot.pago) L.push(`Forma de pago: ${cot.pago}`);
  L.push(`Válida por ${cot.validez} días.`);
  if (n.responsable || n.tel) L.push('', [n.responsable, n.tel].filter(Boolean).join(' · '));
  return L.join('\n');
}

function telWa(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('3')) d = '57' + d;
  return d;
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-accion], [data-ir]');
  if (!b) return;
  if (b.dataset.ir) { irA(b.dataset.ir); if (b.dataset.ir === 'cotizar') pintarFormulario(); return; }
  switch (b.dataset.accion) {
    case 'cerrar-aviso': db.avisoCerrado = true; guardarDb(); $('#aviso-precios').hidden = true; break;
    case 'guardar': guardarCot(false); break;
    case 'nueva':
      cot = nuevaCot(); db.borrador = cot; guardarDb(); pintarFormulario(); window.scrollTo({ top: 0 }); toast('Nueva cotización'); break;
    case 'ver':
      if (!guardarCot(true)) { toast('Agregue al menos una partida con cantidad.'); break; }
      pintarDocumento(); irA('vista'); break;
    case 'volver': irA('cotizar'); pintarFormulario(); break;
    case 'imprimir': window.print(); break;
    case 'whatsapp': {
      const url = `https://wa.me/${telWa(cot.cliente.tel)}?text=${encodeURIComponent(textoWhatsApp())}`;
      window.open(url, '_blank', 'noopener');
      break;
    }
    case 'copiar':
      try { await navigator.clipboard.writeText(textoWhatsApp()); toast('Texto copiado'); } catch { toast('No se pudo copiar en este navegador'); }
      break;
    default:
  }
});

// ---------- Guardadas ----------
function pintarGuardadas() {
  const cont = $('#lista-guardadas');
  if (!db.guardadas.length) { cont.innerHTML = '<p class="vacio">Todavía no ha guardado cotizaciones.</p>'; return; }
  cont.innerHTML = db.guardadas.map((g) => `
    <div class="guardada" data-g="${g.id}">
      <div><b>${esc(g.numero)} · ${esc(g.cliente || 'Sin nombre')}</b><small>${esc(g.obra || '')}${g.obra ? ' · ' : ''}${fechaLarga(g.fecha)}</small></div>
      <strong>${cop(g.total)}</strong>
      <div class="g-acc">
        <button class="btn sec" data-g-acc="abrir">Abrir</button>
        <button class="btn sec" data-g-acc="duplicar">Duplicar</button>
        <button class="btn sec peligro" data-g-acc="borrar">Eliminar</button>
      </div>
    </div>`).join('');
}
$('#lista-guardadas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-g-acc]');
  if (!b) return;
  const id = b.closest('[data-g]').dataset.g;
  const g = db.guardadas.find((x) => x.id === id);
  if (!g) return;
  if (b.dataset.gAcc === 'abrir') {
    cot = JSON.parse(JSON.stringify(g.datos));
    irA('cotizar'); pintarFormulario();
  } else if (b.dataset.gAcc === 'duplicar') {
    cot = Object.assign(JSON.parse(JSON.stringify(g.datos)), { id: uid(), numero: null, fecha: new Date().toISOString().slice(0, 10) });
    irA('cotizar'); pintarFormulario(); toast(`Copia de ${g.numero}: cambie lo que necesite`);
  } else if (b.dataset.gAcc === 'borrar') {
    if (b.dataset.confirmar) {
      db.guardadas = db.guardadas.filter((x) => x.id !== id);
      guardarDb(); pintarGuardadas(); toast(`${g.numero} eliminada`);
    } else {
      b.dataset.confirmar = '1';
      b.textContent = '¿Seguro? Toque otra vez';
      setTimeout(() => { if (b.isConnected) { delete b.dataset.confirmar; b.textContent = 'Eliminar'; } }, 4000);
    }
  }
});

// ---------- Mi negocio ----------
const CAMPOS_NEGOCIO = { 'a-negocio': 'negocio', 'a-responsable': 'responsable', 'a-tel': 'tel', 'a-correo': 'correo', 'a-nit': 'nit', 'a-ciudad': 'ciudadId', 'a-incluye': 'incluye', 'a-noincluye': 'noincluye', 'a-pago': 'pago', 'a-validez': 'validez' };
function pintarAjustes() {
  opcionesCiudad($('#a-ciudad'), db.negocio.ciudadId);
  for (const [id, k] of Object.entries(CAMPOS_NEGOCIO)) if (id !== 'a-ciudad') $('#' + id).value = db.negocio[k] ?? '';
  $('#fuente-txt').textContent = `${FUENTE.nota} Mano de obra en COP, sin materiales. Rendimiento de la cuadrilla (${CUADRILLA}) en m²/día.`;
  const c = ciudadDe(cot.ciudadId);
  $('#tabla-ref').innerHTML = `<table class="ref"><thead><tr><th>Partida</th><th>Und.</th><th class="num">Mínimo</th><th class="num">Promedio</th><th class="num">Máximo</th><th class="num">Rinde</th></tr></thead><tbody>
    ${Object.keys(GRUPOS).map((g) => `<tr class="grupo"><td colspan="6">${esc(GRUPOS[g])} · ${esc(c.id === 'general' ? 'tabla general' : c.nombre)}</td></tr>` + CATALOGO.filter((it) => it.grupo === g).map((it) => {
      const r = rangoUnitario(it, c);
      return `<tr><td>${esc(it.nombre)}</td><td>${it.unidad}</td><td class="num">${cop(r.min)}</td><td class="num">${cop(r.prom)}</td><td class="num">${cop(r.max)}</td><td class="num">${it.rinde ? it.rinde.join('–') : '—'}</td></tr>`;
    }).join('')).join('')}
  </tbody></table>`;
}
let avisoGuardadoT;
$('#v-ajustes').addEventListener('input', (e) => {
  const k = CAMPOS_NEGOCIO[e.target.id];
  if (!k) return;
  db.negocio[k] = e.target.value;
  guardarDb();
  const a = $('#a-guardado');
  a.hidden = false;
  clearTimeout(avisoGuardadoT);
  avisoGuardadoT = setTimeout(() => { a.hidden = true; }, 1500);
});

// ---------- Arranque ----------
pintarFormulario();
if (!db.negocio.negocio && !db.consejoVisto) {
  db.consejoVisto = true;
  guardarDb();
  setTimeout(() => toast('Consejo: ponga los datos de su negocio en «Mi negocio»'), 1200);
}
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}
