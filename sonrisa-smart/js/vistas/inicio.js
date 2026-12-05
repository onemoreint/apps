// Resumen del día: citas de hoy, indicadores del mes y estado de la licencia.
import * as db from '../db.js';
import * as estado from '../estado.js';
import { esc, fechaISO, fechaLarga, hora12, dinero, nombreCompleto, enlaceWhatsApp } from '../util.js';
import { clinica as leerClinica, profesionales, saldoPaciente, ESTADOS_CITA } from '../comun.js';
import { textoRecordatorio } from './agenda.js';

export async function render(main) {
  const hoy = fechaISO(), mes = hoy.slice(0, 7);
  const [cl, pacientes, citas, pagos, presupuestos, profs] = await Promise.all([
    leerClinica(), db.todos('pacientes'), db.todos('citas'), db.todos('pagos'), db.todos('presupuestos'), profesionales(),
  ]);
  const porId = Object.fromEntries(pacientes.map(p => [p.id, p]));
  const citasHoy = citas.filter(c => c.fecha === hoy && c.estado !== 'cancelada').sort((a, b) => a.hora.localeCompare(b.hora));
  const ingresosMes = pagos.filter(p => (p.fecha || '').startsWith(mes)).reduce((a, p) => a + Number(p.valor || 0), 0);
  const porCobrar = pacientes.reduce((a, p) => {
    const s = saldoPaciente(presupuestos.filter(x => x.pacienteId === p.id), pagos.filter(x => x.pacienteId === p.id)).saldo;
    return a + Math.max(0, s);
  }, 0);
  const nuevosMes = pacientes.filter(p => (p.creado || '').startsWith(mes)).length;
  const pendientes = presupuestos.filter(p => p.estado === 'enviado' || p.estado === 'borrador').length;
  const e = estado.get();
  const sinConfigurar = !cl.nombre || !profs.length;

  main.innerHTML = `
  <div class="cabecera"><div><h1>${esc(cl.nombre || 'Bienvenido')}</h1><p class="muted">${fechaLarga(hoy)}</p></div>
    <div class="fila"><a class="btn" href="#/agenda?nueva=1">+ Cita</a><a class="btn sec" href="#/pacientes?nuevo=1">+ Paciente</a></div></div>

  ${sinConfigurar ? `<div class="tarjeta destacada"><h2>Configura tu consultorio en 2 minutos</h2>
    <p>${!cl.nombre ? 'Pon el nombre, el logo y los datos que saldrán en presupuestos y recetas. ' : ''}${!profs.length ? 'Agrega al menos un profesional para poder agendar.' : ''}</p>
    <a class="btn" href="#/ajustes/${!cl.nombre ? 'clinica' : 'equipo'}">Configurar ahora</a></div>` : ''}

  <div class="kpis">
    <div class="kpi"><span>Citas hoy</span><b>${citasHoy.length}</b></div>
    <div class="kpi"><span>Pacientes</span><b>${pacientes.length}</b><small>+${nuevosMes} este mes</small></div>
    <div class="kpi"><span>Ingresos del mes</span><b>${dinero(ingresosMes)}</b></div>
    <div class="kpi"><span>Por cobrar</span><b>${dinero(porCobrar)}</b><small>${pendientes} presupuesto(s) sin cerrar</small></div>
  </div>

  <div class="tarjeta">
    <div class="fila entre"><h2>Agenda de hoy</h2><a href="#/agenda">Ver agenda</a></div>
    ${citasHoy.length ? `<ul class="lista">${citasHoy.map(c => {
      const p = porId[c.pacienteId];
      const prof = profs.find(x => x.id === c.profesionalId);
      return `<li class="cita-fila" style="--c:${esc(prof?.color || '#0E9F8E')}">
        <div class="hora">${hora12(c.hora)}</div>
        <div class="grow"><a href="#/paciente/${c.pacienteId}"><b>${esc(nombreCompleto(p) || 'Paciente borrado')}</b></a>
          <div class="muted">${esc(c.motivo || '')}${prof ? ' · ' + esc(prof.nombre) : ''}</div></div>
        <span class="estado e-${c.estado}">${ESTADOS_CITA[c.estado]}</span>
        ${p?.telefono ? `<a class="btn sec chico" target="_blank" rel="noopener" href="${enlaceWhatsApp(p.telefono, textoRecordatorio(cl, p, c, prof))}" title="Recordar por WhatsApp">WhatsApp</a>` : ''}
      </li>`;
    }).join('')}</ul>` : '<p class="muted">No hay citas para hoy.</p>'}
  </div>

  <div class="tarjeta licencia-mini">
    <h2>Licencia</h2>
    ${e.modo === 'SIN' ? '<p>Sin licencia. <a href="#/activar">Activa una demo gratis</a>.</p>'
      : `<p><b>${esc(e.tipo.nombre)}</b> · plan ${esc(e.plan.nombre)} · ${e.modo === 'VENCIDA' ? '<span class="rojo">vencida</span>' : e.diasRestantes === null ? 'sin vencimiento' : `vence el ${fechaLarga(e.datos.x)}`}</p>`}
  </div>`;
}
