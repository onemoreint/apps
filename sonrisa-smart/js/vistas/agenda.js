// Agenda por día o por semana, con filtros por profesional y consultorio.
import * as db from '../db.js';
import { $, esc, uid, fechaISO, sumarDias, deISO, fechaCorta, fechaLarga, hora12, nombreCompleto, enlaceWhatsApp, modal, toast, datosForm, confirmar } from '../util.js';
import { clinica as leerClinica, profesionales, consultorios, opciones, intentar, ir, ESTADOS_CITA } from '../comun.js';

const aMin = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };

export function textoRecordatorio(cl, p, c, prof) {
  return `Hola ${p.nombres?.split(' ')[0] || ''}, te recordamos tu cita en ${cl.nombre || 'el consultorio'} el ${fechaLarga(c.fecha)} a las ${hora12(c.hora)}${prof ? ' con ' + prof.nombre : ''}.${cl.direccion ? '\nDirección: ' + cl.direccion : ''}\n\nPor favor confírmanos tu asistencia respondiendo este mensaje. ¡Te esperamos!`;
}

/** Busca una cita que choque con otra del mismo profesional o consultorio. */
export function choque(citas, c) {
  const ini = aMin(c.hora), fin = ini + Number(c.duracion || 30);
  return citas.find(o => o.id !== c.id && o.fecha === c.fecha && o.estado !== 'cancelada' &&
    ((c.profesionalId && o.profesionalId === c.profesionalId) || (c.consultorioId && o.consultorioId === c.consultorioId)) &&
    aMin(o.hora) < fin && ini < aMin(o.hora) + Number(o.duracion || 30));
}

const lunes = iso => { const d = deISO(iso); return sumarDias(iso, -((d.getDay() + 6) % 7)); };

export async function render(main, { q }) {
  const fecha = q.f || fechaISO(), vistaSemana = q.v === 'semana';
  const [cl, citas, pacientes, profs, cons] = await Promise.all([leerClinica(), db.todos('citas'), db.todos('pacientes'), profesionales(), consultorios()]);
  const porId = Object.fromEntries(pacientes.map(p => [p.id, p]));
  const filtro = c => (!q.prof || c.profesionalId === q.prof) && (!q.cons || c.consultorioId === q.cons);
  const dias = vistaSemana ? Array.from({ length: 7 }, (_, i) => sumarDias(lunes(fecha), i)) : [fecha];
  const url = cambios => '#/agenda?' + new URLSearchParams(Object.fromEntries(Object.entries({ ...q, nueva: '', ...cambios }).filter(([, v]) => v))).toString();
  const paso = vistaSemana ? 7 : 1;

  const tarjeta = c => {
    const p = porId[c.pacienteId], prof = profs.find(x => x.id === c.profesionalId), con = cons.find(x => x.id === c.consultorioId);
    return `<button class="cita" data-cita="${c.id}" style="--c:${esc(prof?.color || '#0E9F8E')}">
      <span class="hora">${hora12(c.hora)} · ${c.duracion || 30} min</span>
      <b>${esc(nombreCompleto(p) || 'Paciente borrado')}</b>
      <span class="muted">${esc(c.motivo || '')}${prof ? ' · ' + esc(prof.nombre) : ''}${con ? ' · ' + esc(con.nombre) : ''}</span>
      <span class="estado e-${c.estado}">${ESTADOS_CITA[c.estado]}</span></button>`;
  };

  main.innerHTML = `
  <div class="cabecera"><h1>Agenda</h1><button class="btn" id="nueva">+ Nueva cita</button></div>
  <div class="barra">
    <div class="fila">
      <a class="btn sec chico" href="${url({ f: sumarDias(fecha, -paso) })}" aria-label="Anterior">‹</a>
      <a class="btn sec chico" href="${url({ f: fechaISO() })}">Hoy</a>
      <a class="btn sec chico" href="${url({ f: sumarDias(fecha, paso) })}" aria-label="Siguiente">›</a>
      <input type="date" id="ir-fecha" value="${fecha}">
    </div>
    <div class="segmentado"><a href="${url({ v: '' })}" class="${vistaSemana ? '' : 'activo'}">Día</a><a href="${url({ v: 'semana' })}" class="${vistaSemana ? 'activo' : ''}">Semana</a></div>
    <select id="f-prof"><option value="">Todos los profesionales</option>${opciones(profs, q.prof)}</select>
    <select id="f-cons"><option value="">Todos los consultorios</option>${opciones(cons, q.cons)}</select>
  </div>
  <div class="${vistaSemana ? 'semana' : 'dia'}">
    ${dias.map(d => {
      const lista = citas.filter(c => c.fecha === d && filtro(c)).sort((a, b) => a.hora.localeCompare(b.hora));
      return `<section class="col-dia ${d === fechaISO() ? 'hoy' : ''}"><h3>${vistaSemana ? fechaCorta(d) : fechaLarga(d)}</h3>
        ${lista.length ? lista.map(tarjeta).join('') : `<p class="muted vacio-dia">${vistaSemana ? '—' : 'Sin citas este día.'}</p>`}
        ${vistaSemana ? `<button class="mas-cita" data-dia="${d}" aria-label="Nueva cita el ${fechaCorta(d)}">+</button>` : ''}</section>`;
    }).join('')}
  </div>`;

  $('#ir-fecha').onchange = e => e.target.value && ir(url({ f: e.target.value }));
  $('#f-prof').onchange = e => ir(url({ prof: e.target.value }));
  $('#f-cons').onchange = e => ir(url({ cons: e.target.value }));
  const recargar = () => render(main, { q: { ...q, nueva: '' } });
  $('#nueva').onclick = () => formCita({ fecha, profesionalId: q.prof, consultorioId: q.cons }, recargar);
  main.querySelectorAll('[data-dia]').forEach(b => { b.onclick = () => formCita({ fecha: b.dataset.dia }, recargar); });
  main.querySelectorAll('[data-cita]').forEach(b => { b.onclick = () => detalleCita(citas.find(c => c.id === b.dataset.cita), recargar); });
  if (q.nueva) formCita({ fecha, pacienteId: q.paciente }, recargar);
}

/** Ventana para crear o editar una cita. */
export async function formCita(base, alGuardar) {
  const [pacientes, profs, cons, citas] = await Promise.all([db.todos('pacientes'), profesionales(), consultorios(), db.todos('citas')]);
  const dado = Object.fromEntries(Object.entries(base).filter(([, v]) => v !== undefined && v !== '')); // los filtros vacíos no pisan los valores por defecto
  const c = { duracion: 30, estado: 'agendada', hora: '08:00', profesionalId: profs.length === 1 ? profs[0].id : '', consultorioId: cons.length === 1 ? cons[0].id : '', ...dado };
  const etiqueta = p => `${nombreCompleto(p)}${p.documento ? ' — ' + p.documento : ''}`;
  const actual = pacientes.find(p => p.id === c.pacienteId);
  const m = modal(`<h3>${c.id ? 'Editar cita' : 'Nueva cita'}</h3>
  <form id="f-cita" autocomplete="off">
    <label>Paciente<input name="paciente" list="lista-pac" required value="${esc(actual ? etiqueta(actual) : '')}" placeholder="Escribe el nombre o el documento"></label>
    <datalist id="lista-pac">${pacientes.map(p => `<option value="${esc(etiqueta(p))}">`).join('')}</datalist>
    <div id="nuevo-pac" class="oculto caja-suave"><p class="muted">Paciente nuevo: completa su teléfono para recordarle la cita.</p>
      <label>Teléfono<input name="telefono" inputmode="tel" placeholder="300 123 4567"></label></div>
    <div class="grid3">
      <label>Fecha<input type="date" name="fecha" required value="${c.fecha}"></label>
      <label>Hora<input type="time" name="hora" required value="${c.hora}" step="300"></label>
      <label>Duración<select name="duracion">${[15, 20, 30, 45, 60, 90, 120].map(n => `<option ${n === Number(c.duracion) ? 'selected' : ''} value="${n}">${n} min</option>`).join('')}</select></label>
    </div>
    <div class="grid2">
      <label>Profesional<select name="profesionalId" required>${opciones(profs, c.profesionalId, profs.length ? 'Elige…' : 'Primero agrega profesionales en Ajustes')}</select></label>
      <label>Consultorio<select name="consultorioId">${opciones(cons, c.consultorioId, '—')}</select></label>
    </div>
    <label>Motivo<input name="motivo" maxlength="80" value="${esc(c.motivo || '')}" placeholder="Ej: Valoración, control, resina 16"></label>
    <label>Estado<select name="estado">${Object.entries(ESTADOS_CITA).map(([k, v]) => `<option value="${k}" ${k === c.estado ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <p id="aviso-choque" class="alerta-caja oculto"></p>
    <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div>
  </form>`);
  const f = $('#f-cita', m);
  const buscar = txt => pacientes.find(p => etiqueta(p) === txt.trim());
  f.paciente.oninput = () => $('#nuevo-pac', m).classList.toggle('oculto', !f.paciente.value.trim() || !!buscar(f.paciente.value));
  f.onsubmit = e => {
    e.preventDefault();
    intentar(async () => {
      const d = datosForm(f);
      let p = buscar(d.paciente);
      const cita = { ...c, fecha: d.fecha, hora: d.hora, duracion: Number(d.duracion), profesionalId: d.profesionalId, consultorioId: d.consultorioId, motivo: d.motivo.trim(), estado: d.estado };
      const otro = choque(citas, cita);
      const aviso = $('#aviso-choque', m);
      if (otro && aviso.dataset.ok !== '1') {
        const po = pacientes.find(x => x.id === otro.pacienteId);
        aviso.textContent = `Choca con la cita de ${nombreCompleto(po) || 'otro paciente'} a las ${hora12(otro.hora)} (mismo profesional o consultorio). Pulsa Guardar otra vez para agendarla igual.`;
        aviso.classList.remove('oculto'); aviso.dataset.ok = '1';
        return;
      }
      if (!p) {
        const partes = d.paciente.trim().split(/\s+/);
        const k = Math.max(1, Math.floor(partes.length / 2)); // "Juan Pérez López" → Juan | Pérez López
        p = await db.guardar('pacientes', { id: uid(), nombres: partes.slice(0, k).join(' '), apellidos: partes.slice(k).join(' '), telefono: d.telefono || '', denticion: 'permanente', odo: {} });
      }
      cita.pacienteId = p.id;
      cita.id ||= uid();
      await db.guardar('citas', cita);
      toast('Cita guardada');
      m.cerrar();
      alGuardar?.();
    });
  };
}

async function detalleCita(c, alCambiar) {
  const [cl, p, profs, cons] = await Promise.all([leerClinica(), db.uno('pacientes', c.pacienteId), profesionales(), consultorios()]);
  const prof = profs.find(x => x.id === c.profesionalId), con = cons.find(x => x.id === c.consultorioId);
  const m = modal(`<h3>${esc(nombreCompleto(p) || 'Paciente borrado')}</h3>
    <p>${fechaLarga(c.fecha)} · ${hora12(c.hora)} · ${c.duracion || 30} min<br>
    ${esc(c.motivo || 'Sin motivo')}${prof ? ' · ' + esc(prof.nombre) : ''}${con ? ' · ' + esc(con.nombre) : ''}</p>
    <div class="segmentado estados">${Object.entries(ESTADOS_CITA).map(([k, v]) => `<button data-estado="${k}" class="${k === c.estado ? 'activo' : ''}">${v}</button>`).join('')}</div>
    <div class="acciones envolver">
      ${p ? `<a class="btn verde" href="#/paciente/${p.id}/evoluciones?cita=${c.id}" data-cerrar>Atender</a>` : ''}
      ${p?.telefono ? `<a class="btn sec" target="_blank" rel="noopener" href="${enlaceWhatsApp(p.telefono, textoRecordatorio(cl, p, c, prof))}">Recordar por WhatsApp</a>` : ''}
      <button class="btn sec" data-editar>Editar</button>
      <button class="btn sec peligro-txt" data-borrar>Eliminar</button>
    </div>`);
  m.querySelectorAll('[data-estado]').forEach(b => {
    b.onclick = () => intentar(async () => { await db.guardar('citas', { ...c, estado: b.dataset.estado }); m.cerrar(); toast('Estado actualizado'); alCambiar(); });
  });
  m.querySelector('[data-editar]').onclick = () => { m.cerrar(); formCita(c, alCambiar); };
  m.querySelector('[data-borrar]').onclick = async () => {
    if (await confirmar('Se eliminará esta cita. Si el paciente no vino, mejor márcala como «No asistió».', { si: 'Eliminar', peligro: true })) {
      intentar(async () => { await db.borrar('citas', c.id); m.cerrar(); alCambiar(); });
    }
  };
}
