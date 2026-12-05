// Ficha del paciente: resumen, odontograma, evoluciones, presupuestos, pagos y documentos.
import * as db from '../db.js';
import * as estado from '../estado.js';
import { $, $$, esc, uid, fechaISO, fechaLarga, fechaCorta, hora12, dinero, edad, nombreCompleto, enlaceWhatsApp, modal, toast, datosForm, confirmar } from '../util.js';
import { clinica as leerClinica, profesionales, opciones, intentar, ir, consecutivo, saldoPaciente, totalPresupuesto, ESTADOS_CITA } from '../comun.js';
import * as odo from '../odontograma.js';
import * as imp from '../impresion.js';
import { formPaciente } from './pacientes.js';

const PESTANAS = { resumen: 'Resumen', odontograma: 'Odontograma', evoluciones: 'Evoluciones', presupuestos: 'Presupuestos', pagos: 'Pagos', documentos: 'Documentos' };
const ESTADOS_PRES = { borrador: 'Borrador', enviado: 'Enviado', aceptado: 'Aceptado', rechazado: 'Rechazado' };
const METODOS = ['Efectivo', 'Transferencia', 'Nequi', 'Daviplata', 'Tarjeta', 'Otro'];

export async function render(main, { partes, q }) {
  const [id, tab = 'resumen'] = partes;
  const p = await db.uno('pacientes', id);
  if (!p) { main.innerHTML = '<div class="vacio"><h2>Paciente no encontrado</h2><a class="btn" href="#/pacientes">Volver</a></div>'; return; }
  const [cl, profs, citas, evoluciones, presupuestos, pagos, documentos] = await Promise.all([
    leerClinica(), profesionales(),
    db.todos('citas').then(l => l.filter(x => x.pacienteId === id)),
    db.todos('evoluciones').then(l => l.filter(x => x.pacienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado.localeCompare(a.creado))),
    db.todos('presupuestos').then(l => l.filter(x => x.pacienteId === id).sort((a, b) => b.creado.localeCompare(a.creado))),
    db.todos('pagos').then(l => l.filter(x => x.pacienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha))),
    db.todos('documentos').then(l => l.filter(x => x.pacienteId === id).sort((a, b) => b.creado.localeCompare(a.creado))),
  ]);
  const ctx = { main, p, cl, profs, citas, evoluciones, presupuestos, pagos, documentos, q, recargar: () => render(main, { partes, q: {} }) };
  const s = saldoPaciente(presupuestos, pagos);
  const alerta = p.antecedentes?.alergias || p.antecedentes?.enfermedades;

  main.innerHTML = `
  <a class="volver" href="#/pacientes">‹ Pacientes</a>
  <div class="cabecera pac-cab">
    <div class="fila"><span class="avatar grande">${esc((p.nombres || '?')[0])}${esc((p.apellidos || '')[0] || '')}</span>
      <div><h1>${esc(nombreCompleto(p))}</h1><p class="muted">${[p.documento, edad(p.nacimiento), p.telefono, p.eps].filter(Boolean).map(esc).join(' · ') || 'Sin datos de contacto'}</p></div></div>
    <div class="fila envolver">
      <a class="btn" href="#/agenda?nueva=1&paciente=${p.id}">+ Cita</a>
      ${p.telefono ? `<a class="btn sec" target="_blank" rel="noopener" href="${enlaceWhatsApp(p.telefono, `Hola ${p.nombres.split(' ')[0]}, te escribimos de ${cl.nombre || 'tu consultorio odontológico'}.`)}">WhatsApp</a>` : ''}
      <button class="btn sec" id="editar">Editar</button>
      <button class="btn sec" id="historia">Imprimir historia</button>
    </div>
  </div>
  ${alerta ? `<div class="alerta-caja"><b>Atención:</b> ${esc([p.antecedentes.alergias && 'Alergias: ' + p.antecedentes.alergias, p.antecedentes.enfermedades].filter(Boolean).join(' · '))}</div>` : ''}
  <nav class="pestanas">${Object.entries(PESTANAS).map(([k, v]) => `<a href="#/paciente/${p.id}/${k}" class="${k === tab ? 'activo' : ''}">${v}${k === 'pagos' && s.saldo > 0 ? ' <span class="punto"></span>' : ''}</a>`).join('')}</nav>
  <div id="contenido"></div>`;

  $('#editar').onclick = () => formPaciente(p, ctx.recargar);
  $('#historia').onclick = () => imp.historia(cl, p, evoluciones, profs);
  const fn = { resumen, odontograma, evoluciones: tabEvoluciones, presupuestos: tabPresupuestos, pagos: tabPagos, documentos: tabDocumentos }[tab] || resumen;
  await fn($('#contenido'), ctx);
}

/* ---------- Resumen ---------- */
function resumen(el, { p, citas, presupuestos, pagos, profs }) {
  const a = p.antecedentes || {};
  const s = saldoPaciente(presupuestos, pagos);
  const proximas = citas.filter(c => c.fecha >= fechaISO() && c.estado !== 'cancelada').sort((x, y) => (x.fecha + x.hora).localeCompare(y.fecha + y.hora));
  const pasadas = citas.filter(c => c.fecha < fechaISO()).sort((x, y) => (y.fecha + y.hora).localeCompare(x.fecha + x.hora)).slice(0, 5);
  const filaCita = c => `<li><b>${fechaCorta(c.fecha)} · ${hora12(c.hora)}</b> ${esc(c.motivo || '')} <span class="muted">${esc(profs.find(x => x.id === c.profesionalId)?.nombre || '')}</span> <span class="estado e-${c.estado}">${ESTADOS_CITA[c.estado]}</span></li>`;
  el.innerHTML = `
  <div class="kpis">
    <div class="kpi"><span>Tratamiento aprobado</span><b>${dinero(s.aprobado)}</b></div>
    <div class="kpi"><span>Pagado</span><b>${dinero(s.pagado)}</b></div>
    <div class="kpi ${s.saldo > 0 ? 'rojo' : ''}"><span>Saldo</span><b>${dinero(s.saldo)}</b></div>
  </div>
  <div class="grid2">
    <div class="tarjeta"><h2>Antecedentes</h2>
      <dl class="datos"><dt>Motivo de consulta</dt><dd>${esc(a.motivo || '—')}</dd><dt>Alergias</dt><dd>${esc(a.alergias || 'Ninguna referida')}</dd>
      <dt>Medicamentos</dt><dd>${esc(a.medicamentos || '—')}</dd><dt>Enfermedades</dt><dd>${esc(a.enfermedades || '—')}</dd>
      ${p.acudiente ? `<dt>Acudiente</dt><dd>${esc(p.acudiente)}</dd>` : ''}${p.correo ? `<dt>Correo</dt><dd>${esc(p.correo)}</dd>` : ''}</dl></div>
    <div class="tarjeta"><h2>Citas</h2>
      ${proximas.length ? `<h4>Próximas</h4><ul class="lista simple">${proximas.map(filaCita).join('')}</ul>` : '<p class="muted">Sin citas próximas.</p>'}
      ${pasadas.length ? `<h4>Anteriores</h4><ul class="lista simple">${pasadas.map(filaCita).join('')}</ul>` : ''}</div>
  </div>
  <p class="der"><button class="btn sec peligro-txt chico" id="borrar-pac">Eliminar paciente</button></p>`;
  $('#borrar-pac', el).onclick = async () => {
    if (!(await confirmar(`Se eliminará a ${nombreCompleto(p)} con TODA su historia, citas, presupuestos, pagos y documentos. Esto no se puede deshacer.`, { si: 'Eliminar todo', peligro: true }))) return;
    intentar(async () => {
      for (const col of ['citas', 'evoluciones', 'presupuestos', 'pagos', 'documentos']) {
        for (const r of (await db.todos(col)).filter(x => x.pacienteId === p.id)) await db.borrar(col, r.id);
      }
      await db.borrar('pacientes', p.id);
      toast('Paciente eliminado'); ir('#/pacientes');
    });
  };
}

/* ---------- Odontograma ---------- */
function odontograma(el, ctx) {
  const { p } = ctx;
  let marcas = p.odo || {}, herramienta = 'caries', denticion = p.denticion || 'permanente';
  const grupos = [['Superficie', Object.entries(odo.CONDICIONES).filter(([, c]) => c.sup)], ['Pieza completa', Object.entries(odo.CONDICIONES).filter(([, c]) => !c.sup)]];
  el.innerHTML = `
  <div class="tarjeta">
    <div class="fila entre envolver"><p class="muted">Elige una marca y toca la superficie o la pieza. <b class="rojo">Rojo</b> = por hacer · <b class="azul">Azul</b> = realizado.</p>
      <select id="denticion">${['permanente', 'temporal', 'mixta'].map(d => `<option value="${d}" ${d === denticion ? 'selected' : ''}>Dentición ${d}</option>`).join('')}</select></div>
    <div class="herramientas">
      ${grupos.map(([t, lista]) => `<div><small>${t}</small><div class="fila envolver">${lista.map(([k, c]) => `<button class="herr" data-h="${k}" style="--c:${c.color}"><i></i>${c.nombre}</button>`).join('')}</div></div>`).join('')}
      <div><small>Corregir</small><div class="fila"><button class="herr" data-h="borrar" style="--c:#94A3B8"><i></i>Borrar</button></div></div>
    </div>
    <div id="svg-odo" class="odo-caja"></div>
  </div>
  <div class="grid2">
    <div class="tarjeta"><h2>Hallazgos</h2><div id="lista-odo"></div></div>
    <div class="tarjeta"><h2>Pendiente por hacer</h2><div id="pend-odo"></div></div>
  </div>`;
  const pintar = () => {
    $('#svg-odo', el).innerHTML = odo.svg(marcas, denticion);
    $$('.herr', el).forEach(b => b.classList.toggle('activo', b.dataset.h === herramienta));
    const r = odo.resumen(marcas);
    $('#lista-odo', el).innerHTML = r.length ? `<ul class="lista simple">${r.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted">Sin hallazgos.</p>';
    const pend = odo.pendientes(marcas);
    $('#pend-odo', el).innerHTML = pend.length
      ? `<ul class="lista simple">${pend.map(x => `<li><b>${x.diente}</b> ${esc(odo.CONDICIONES[x.cond].nombre)}${x.sup ? ' (' + x.sup + ')' : ''}</li>`).join('')}</ul>
         <button class="btn verde" id="a-presupuesto">Crear presupuesto con esto</button>`
      : '<p class="muted">Nada pendiente. Marca caries, extracciones u otros hallazgos en rojo para presupuestarlos.</p>';
    const bp = $('#a-presupuesto', el);
    if (bp) bp.onclick = () => desdeOdontograma(ctx, pend);
  };
  const guardar = () => intentar(async () => {
    const nuevo = await db.guardar('pacientes', { ...p, odo: marcas, denticion });
    Object.assign(p, nuevo);
    return true;
  });
  el.addEventListener('click', async e => {
    const h = e.target.closest('[data-h]');
    if (h) { herramienta = h.dataset.h; pintar(); return; }
    const sup = e.target.closest('[data-sup]');
    const pieza = e.target.closest('.pieza');
    if (!pieza) return;
    const antes = marcas;
    marcas = odo.aplicar(marcas, pieza.dataset.diente, sup?.dataset.sup, herramienta);
    if (!(await guardar())) marcas = antes;
    pintar();
  });
  $('#denticion', el).onchange = async e => { const antes = denticion; denticion = e.target.value; if (!(await guardar())) { denticion = antes; e.target.value = antes; } pintar(); };
  pintar();
}

async function desdeOdontograma(ctx, pendientes) {
  const catalogo = await db.todos('tratamientos');
  const items = pendientes.map(x => {
    const c = odo.CONDICIONES[x.cond];
    const t = catalogo.find(t => t.clave === c.trat);
    const cant = c.sup && x.cond !== 'sellante_ind' ? Math.max(1, x.sup.length) : 1; // resina: una por superficie
    return { tratamientoId: t?.id || '', nombre: t?.nombre || c.nombre, diente: x.diente + (x.sup ? ' ' + x.sup : ''), cant, precio: t?.precio || 0 };
  });
  formPresupuesto(ctx, { items, estado: 'borrador', descuento: 0 });
}

/* ---------- Evoluciones ---------- */
function tabEvoluciones(el, ctx) {
  const { p, evoluciones, profs, citas, q } = ctx;
  const nombreProf = id => profs.find(x => x.id === id)?.nombre || '';
  el.innerHTML = `
  <div class="fila entre"><h2>Evoluciones</h2><button class="btn" id="nueva-evo">+ Registrar atención</button></div>
  ${evoluciones.length ? evoluciones.map(e => `<article class="tarjeta evo">
    <div class="fila entre"><b>${fechaLarga(e.fecha)}</b><span class="muted">${esc(nombreProf(e.profesionalId))}</span></div>
    ${e.procedimiento ? `<p><b>${esc(e.procedimiento)}</b></p>` : ''}${e.nota ? `<p>${esc(e.nota).replace(/\n/g, '<br>')}</p>` : ''}
    <button class="btn sec chico" data-editar="${e.id}">Editar</button></article>`).join('')
    : '<div class="vacio"><p>Aún no hay atenciones registradas.</p></div>'}`;
  const abrir = async (base) => {
    const cat = await db.todos('tratamientos');
    const m = modal(`<h3>${base.id ? 'Editar atención' : 'Registrar atención'}</h3>
      <form id="f-evo"><div class="grid2">
        <label>Fecha<input type="date" name="fecha" required value="${base.fecha || fechaISO()}"></label>
        <label>Profesional<select name="profesionalId">${opciones(profs, base.profesionalId, '—')}</select></label></div>
        <label>Procedimiento realizado<input name="procedimiento" list="lista-trat" maxlength="120" value="${esc(base.procedimiento || '')}" placeholder="Ej: Resina 16 OD"></label>
        <datalist id="lista-trat">${cat.map(t => `<option value="${esc(t.nombre)}">`).join('')}</datalist>
        <label>Nota de evolución<textarea name="nota" rows="6" placeholder="Hallazgos, anestesia, materiales, indicaciones, próximo control…">${esc(base.nota || '')}</textarea></label>
        <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`, { ancho: 620 });
    $('#f-evo', m).onsubmit = e => {
      e.preventDefault();
      intentar(async () => {
        const d = datosForm(e.target);
        await db.guardar('evoluciones', { ...base, id: base.id || uid(), pacienteId: p.id, fecha: d.fecha, profesionalId: d.profesionalId, procedimiento: d.procedimiento.trim(), nota: d.nota.trim() });
        if (base.citaId) { const c = citas.find(x => x.id === base.citaId); if (c && c.estado !== 'atendida') await db.guardar('citas', { ...c, estado: 'atendida' }); }
        toast('Atención registrada'); m.cerrar(); ir(`#/paciente/${p.id}/evoluciones`); ctx.recargar();
      });
    };
  };
  $('#nueva-evo', el).onclick = () => abrir({});
  el.querySelectorAll('[data-editar]').forEach(b => { b.onclick = () => abrir(evoluciones.find(x => x.id === b.dataset.editar)); });
  if (q.cita) { const c = citas.find(x => x.id === q.cita); if (c) abrir({ citaId: c.id, fecha: c.fecha, profesionalId: c.profesionalId, procedimiento: c.motivo }); }
}

/* ---------- Presupuestos ---------- */
function tabPresupuestos(el, ctx) {
  const { p, presupuestos } = ctx;
  el.innerHTML = `
  <div class="fila entre"><h2>Presupuestos</h2><div class="fila"><a class="btn sec" href="#/paciente/${p.id}/odontograma">Desde odontograma</a><button class="btn" id="nuevo-pres">+ Presupuesto</button></div></div>
  ${presupuestos.length ? `<ul class="lista tarjeta">${presupuestos.map(x => `<li class="fila entre envolver">
    <div><b>N.º ${x.numero}</b> · ${fechaCorta(x.creado.slice(0, 10))}<div class="muted">${x.items.length} tratamiento(s)</div></div>
    <div class="fila"><b>${dinero(totalPresupuesto(x))}</b><span class="estado p-${x.estado}">${ESTADOS_PRES[x.estado]}</span>
    <button class="btn sec chico" data-abrir="${x.id}">Abrir</button></div></li>`).join('')}</ul>`
    : '<div class="vacio"><p>Sin presupuestos. Créalo desde el catálogo o desde lo marcado en el odontograma.</p></div>'}`;
  $('#nuevo-pres', el).onclick = () => formPresupuesto(ctx, { items: [], estado: 'borrador', descuento: 0 });
  el.querySelectorAll('[data-abrir]').forEach(b => { b.onclick = () => formPresupuesto(ctx, presupuestos.find(x => x.id === b.dataset.abrir)); });
}

async function formPresupuesto(ctx, base) {
  const { p, cl, profs } = ctx;
  const catalogo = (await db.todos('tratamientos')).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const pres = structuredClone(base);
  pres.profesionalId ||= profs.length === 1 ? profs[0].id : '';
  const m = modal(`<h3>${pres.numero ? 'Presupuesto N.º ' + pres.numero : 'Nuevo presupuesto'}</h3>
    <div class="fila envolver agregar-item">
      <select id="sel-trat"><option value="">Agregar tratamiento del catálogo…</option>${catalogo.map(t => `<option value="${t.id}">${esc(t.nombre)} · ${dinero(t.precio)}</option>`).join('')}</select>
      <input id="sel-diente" placeholder="Pieza (opcional)" maxlength="12" style="max-width:140px">
      <button class="btn sec" id="agregar">Agregar</button>
    </div>
    <div class="tabla-scroll"><table class="tabla"><thead><tr><th>Tratamiento</th><th>Pieza</th><th>Cant.</th><th>Valor</th><th class="der">Total</th><th></th></tr></thead><tbody id="items"></tbody></table></div>
    <div class="grid3">
      <label>Descuento %<input type="number" id="descuento" min="0" max="100" step="1" value="${Number(pres.descuento) || 0}"></label>
      <label>Profesional<select id="prof">${opciones(profs, pres.profesionalId, '—')}</select></label>
      <label>Estado<select id="estado">${Object.entries(ESTADOS_PRES).map(([k, v]) => `<option value="${k}" ${k === pres.estado ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    </div>
    <label>Notas<input id="notas" maxlength="200" value="${esc(pres.notas || '')}" placeholder="Ej: Plan en 3 citas, abono inicial del 50%"></label>
    <p class="total-pres">Total: <b id="total"></b></p>
    <div class="acciones envolver">
      ${pres.id ? '<button class="btn sec peligro-txt" id="borrar">Eliminar</button>' : ''}
      <button class="btn sec" data-cerrar>Cerrar</button>
      <button class="btn sec" id="imprimir">PDF / Imprimir</button>
      ${p.telefono ? '<button class="btn sec" id="whatsapp">Enviar por WhatsApp</button>' : ''}
      <button class="btn" id="guardar">Guardar</button>
    </div>`, { ancho: 820 });

  const leerCampos = () => {
    pres.descuento = Math.min(100, Math.max(0, Number($('#descuento', m).value) || 0));
    pres.profesionalId = $('#prof', m).value;
    pres.estado = $('#estado', m).value;
    pres.notas = $('#notas', m).value.trim();
  };
  const pintar = () => {
    $('#items', m).innerHTML = pres.items.length ? pres.items.map((i, n) => `<tr>
      <td><input data-i="${n}" data-k="nombre" value="${esc(i.nombre)}" maxlength="80"></td>
      <td><input data-i="${n}" data-k="diente" value="${esc(i.diente || '')}" maxlength="12" class="corto"></td>
      <td><input data-i="${n}" data-k="cant" type="number" min="1" step="1" value="${i.cant}" class="corto"></td>
      <td><input data-i="${n}" data-k="precio" type="number" min="0" step="1000" value="${i.precio}" class="medio"></td>
      <td class="der">${dinero(i.cant * i.precio)}</td>
      <td><button class="x" data-quitar="${n}" aria-label="Quitar">×</button></td></tr>`).join('')
      : '<tr><td colspan="6" class="muted">Agrega tratamientos del catálogo.</td></tr>';
    leerCampos();
    $('#total', m).textContent = dinero(totalPresupuesto(pres));
  };
  m.addEventListener('input', e => {
    const i = e.target.dataset.i;
    if (i !== undefined) {
      const k = e.target.dataset.k;
      pres.items[i][k] = ['cant', 'precio'].includes(k) ? Math.max(0, Number(e.target.value) || 0) : e.target.value;
      e.target.closest('tr').children[4].textContent = dinero(pres.items[i].cant * pres.items[i].precio);
    }
    leerCampos();
    $('#total', m).textContent = dinero(totalPresupuesto(pres));
  });
  m.addEventListener('click', e => { const q = e.target.closest('[data-quitar]'); if (q) { pres.items.splice(Number(q.dataset.quitar), 1); pintar(); } });
  $('#agregar', m).onclick = () => {
    const t = catalogo.find(x => x.id === $('#sel-trat', m).value);
    if (!t) return toast('Elige un tratamiento', 'error');
    pres.items.push({ tratamientoId: t.id, nombre: t.nombre, diente: $('#sel-diente', m).value.trim(), cant: 1, precio: t.precio });
    $('#sel-trat', m).value = ''; $('#sel-diente', m).value = '';
    pintar();
  };
  const guardar = async () => {
    leerCampos();
    pres.items = pres.items.filter(i => i.nombre.trim()).map(i => ({ ...i, cant: Math.max(1, Math.round(i.cant)) }));
    if (!pres.items.length) { toast('Agrega al menos un tratamiento', 'error'); return null; }
    const guardado = await intentar(async () => {
      estado.exigirEscritura(); // antes de gastar un número consecutivo
      const nuevo = { ...pres, id: pres.id || uid(), pacienteId: p.id, numero: pres.numero || await consecutivo('presupuesto') };
      const r = await db.guardar('presupuestos', nuevo);
      Object.assign(pres, r);
      return r;
    });
    return guardado || null;
  };
  $('#guardar', m).onclick = async () => { if (await guardar()) { toast('Presupuesto guardado'); m.cerrar(); ctx.recargar(); } };
  $('#imprimir', m).onclick = async () => { if (await guardar()) imp.presupuesto(cl, p, pres, profs.find(x => x.id === pres.profesionalId)); };
  const bw = $('#whatsapp', m);
  if (bw) bw.onclick = async () => {
    if (!(await guardar())) return;
    if (pres.estado === 'borrador') { pres.estado = 'enviado'; await intentar(() => db.guardar('presupuestos', pres)); $('#estado', m).value = 'enviado'; }
    const lineas = pres.items.map(i => `• ${i.nombre}${i.diente ? ' (pieza ' + i.diente + ')' : ''}${i.cant > 1 ? ' x' + i.cant : ''}: ${dinero(i.cant * i.precio)}`).join('\n');
    const texto = `Hola ${p.nombres.split(' ')[0]}, te compartimos tu presupuesto N.º ${pres.numero} de ${cl.nombre || 'nuestro consultorio'}:\n\n${lineas}${pres.descuento ? `\nDescuento: ${pres.descuento}%` : ''}\n\n*Total: ${dinero(totalPresupuesto(pres))}*\n\nVálido por ${cl.validez || 30} días. Si quieres, te enviamos el PDF. ¿Agendamos para empezar?`;
    window.open(enlaceWhatsApp(p.telefono, texto), '_blank', 'noopener');
  };
  const bb = $('#borrar', m);
  if (bb) bb.onclick = async () => { if (await confirmar('¿Eliminar este presupuesto?', { si: 'Eliminar', peligro: true })) intentar(async () => { await db.borrar('presupuestos', pres.id); m.cerrar(); ctx.recargar(); }); };
  pintar();
}

/* ---------- Pagos ---------- */
function tabPagos(el, ctx) {
  const { p, pagos, presupuestos, cl } = ctx;
  const s = saldoPaciente(presupuestos, pagos);
  const aceptados = presupuestos.filter(x => x.estado === 'aceptado');
  el.innerHTML = `
  <div class="kpis"><div class="kpi"><span>Aprobado</span><b>${dinero(s.aprobado)}</b></div><div class="kpi"><span>Pagado</span><b>${dinero(s.pagado)}</b></div>
    <div class="kpi ${s.saldo > 0 ? 'rojo' : ''}"><span>${s.saldo < 0 ? 'Saldo a favor' : 'Saldo'}</span><b>${dinero(Math.abs(s.saldo))}</b></div></div>
  ${!aceptados.length ? '<p class="muted">El saldo se calcula con los presupuestos en estado «Aceptado».</p>' : ''}
  <div class="fila entre"><h2>Pagos y abonos</h2><button class="btn" id="nuevo-pago">+ Registrar pago</button></div>
  ${pagos.length ? `<ul class="lista tarjeta">${pagos.map(x => `<li class="fila entre envolver"><div><b>${dinero(x.valor)}</b> · ${esc(x.metodo)}<div class="muted">${fechaLarga(x.fecha)}${x.nota ? ' · ' + esc(x.nota) : ''}</div></div>
    <div class="fila">${p.telefono ? `<a class="btn sec chico" target="_blank" rel="noopener" href="${enlaceWhatsApp(p.telefono, `Hola ${p.nombres.split(' ')[0]}, confirmamos tu pago de ${dinero(x.valor)} (${x.metodo}) del ${fechaLarga(x.fecha)} en ${cl.nombre || 'nuestro consultorio'}. ¡Gracias!`)}">Comprobante</a>` : ''}
    <button class="btn sec chico peligro-txt" data-borrar="${x.id}">Eliminar</button></div></li>`).join('')}</ul>` : '<div class="vacio"><p>Sin pagos registrados.</p></div>'}`;
  $('#nuevo-pago', el).onclick = () => {
    const m = modal(`<h3>Registrar pago</h3><form id="f-pago"><div class="grid2">
      <label>Valor (COP)<input type="number" name="valor" required min="1" step="1" inputmode="numeric" value="${s.saldo > 0 ? s.saldo : ''}"></label>
      <label>Fecha<input type="date" name="fecha" required value="${fechaISO()}"></label>
      <label>Método<select name="metodo">${METODOS.map(x => `<option>${x}</option>`).join('')}</select></label>
      <label>Presupuesto<select name="presupuestoId"><option value="">—</option>${aceptados.map(x => `<option value="${x.id}">N.º ${x.numero} · ${dinero(totalPresupuesto(x))}</option>`).join('')}</select></label></div>
      <label>Nota<input name="nota" maxlength="120" placeholder="Ej: abono inicial"></label>
      <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`);
    $('#f-pago', m).onsubmit = e => {
      e.preventDefault();
      intentar(async () => {
        const d = datosForm(e.target);
        await db.guardar('pagos', { id: uid(), pacienteId: p.id, valor: Math.round(Number(d.valor)), fecha: d.fecha, metodo: d.metodo, presupuestoId: d.presupuestoId, nota: d.nota.trim() });
        toast('Pago registrado'); m.cerrar(); ctx.recargar();
      });
    };
  };
  el.querySelectorAll('[data-borrar]').forEach(b => {
    b.onclick = async () => { if (await confirmar('¿Eliminar este pago?', { si: 'Eliminar', peligro: true })) intentar(async () => { await db.borrar('pagos', b.dataset.borrar); ctx.recargar(); }); };
  });
}

/* ---------- Documentos: recetas y consentimientos ---------- */
async function tabDocumentos(el, ctx) {
  const { p, documentos, profs, cl } = ctx;
  const plantillas = (await db.todos('plantillas')).filter(x => x.tipo === 'consentimiento').sort((a, b) => a.nombre.localeCompare(b.nombre));
  el.innerHTML = `
  <div class="fila entre envolver"><h2>Documentos</h2><div class="fila"><button class="btn sec" id="nueva-receta">+ Receta</button><button class="btn" id="nuevo-cons">+ Consentimiento</button></div></div>
  ${documentos.length ? `<ul class="lista tarjeta">${documentos.map(d => `<li class="fila entre envolver"><div><b>${esc(d.titulo)}</b><div class="muted">${fechaLarga(d.creado.slice(0, 10))}</div></div>
    <div class="fila"><button class="btn sec chico" data-imprimir="${d.id}">PDF / Imprimir</button><button class="btn sec chico peligro-txt" data-borrar="${d.id}">Eliminar</button></div></li>`).join('')}</ul>`
    : '<div class="vacio"><p>Sin recetas ni consentimientos.</p></div>'}`;

  const imprimirDoc = d => {
    const prof = profs.find(x => x.id === d.profesionalId);
    (d.tipo === 'receta' ? imp.receta : imp.consentimiento)(cl, p, d, prof);
  };
  const guardarDoc = (d, m) => intentar(async () => {
    const r = await db.guardar('documentos', { ...d, id: uid(), pacienteId: p.id });
    m.cerrar(); toast('Documento guardado'); imprimirDoc(r); ctx.recargar();
  });

  $('#nueva-receta', el).onclick = () => {
    const m = modal(`<h3>Nueva receta</h3><form id="f-rec">
      <label>Profesional<select name="profesionalId">${opciones(profs, profs.length === 1 ? profs[0].id : '', '—')}</select></label>
      <label>Indicaciones<textarea name="cuerpo" rows="8" required placeholder="Ej:\n1. Ibuprofeno 400 mg — 1 tableta cada 8 horas por 3 días.\n2. Enjuague de clorhexidina 0,12 % — 2 veces al día por 7 días."></textarea></label>
      <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar e imprimir</button></div></form>`, { ancho: 620 });
    $('#f-rec', m).onsubmit = e => { e.preventDefault(); const d = datosForm(e.target); guardarDoc({ tipo: 'receta', titulo: 'Receta', profesionalId: d.profesionalId, cuerpo: d.cuerpo.trim() }, m); };
  };

  $('#nuevo-cons', el).onclick = () => {
    const m = modal(`<h3>Consentimiento informado</h3><form id="f-con">
      <div class="grid2"><label>Plantilla<select name="plantilla">${plantillas.map(x => `<option value="${x.id}">${esc(x.nombre)}</option>`).join('')}</select></label>
      <label>Profesional<select name="profesionalId">${opciones(profs, profs.length === 1 ? profs[0].id : '', '—')}</select></label></div>
      <label>Tratamiento<input name="tratamiento" maxlength="120" placeholder="Ej: exodoncia de la pieza 38"></label>
      <label>Texto (puedes ajustarlo)<textarea name="cuerpo" rows="10" required></textarea></label>
      <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar e imprimir</button></div></form>`, { ancho: 680 });
    const f = $('#f-con', m);
    const llenar = () => {
      const pl = plantillas.find(x => x.id === f.plantilla.value);
      const prof = profs.find(x => x.id === f.profesionalId.value);
      const vars = { paciente: nombreCompleto(p), documento: p.documento || '________', profesional: prof?.nombre || 'el profesional tratante', clinica: cl.nombre || 'el consultorio', tratamiento: f.tratamiento.value.trim() || '________', fecha: fechaLarga(fechaISO()) };
      f.cuerpo.value = (pl?.cuerpo || '').replace(/\{(\w+)\}/g, (t, k) => vars[k] ?? t);
    };
    f.plantilla.onchange = f.profesionalId.onchange = f.tratamiento.oninput = llenar;
    llenar();
    f.onsubmit = e => { e.preventDefault(); const d = datosForm(f); guardarDoc({ tipo: 'consentimiento', titulo: plantillas.find(x => x.id === d.plantilla)?.nombre || 'Consentimiento informado', profesionalId: d.profesionalId, cuerpo: d.cuerpo.trim() }, m); };
  };

  el.querySelectorAll('[data-imprimir]').forEach(b => { b.onclick = () => imprimirDoc(documentos.find(x => x.id === b.dataset.imprimir)); });
  el.querySelectorAll('[data-borrar]').forEach(b => {
    b.onclick = async () => { if (await confirmar('¿Eliminar este documento?', { si: 'Eliminar', peligro: true })) intentar(async () => { await db.borrar('documentos', b.dataset.borrar); ctx.recargar(); }); };
  });
}
