// Piezas que comparten las vistas.
import * as db from './db.js';
import { modal, toast, esc } from './util.js';

/** WhatsApp del vendedor (JC Soluciones Tecnológicas) para pedir demos y renovar. */
export const VENDEDOR = { nombre: 'JC Soluciones Tecnológicas', whatsapp: '573126387467' };

export const ir = ruta => { location.hash = ruta; };

/** Ejecuta una acción y muestra el error de forma amable. Los bloqueos de licencia llevan a la pantalla de licencia. */
export async function intentar(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e.licencia) {
      modal(`<h3>Función bloqueada</h3><p>${esc(e.message)}</p>
        <div class="acciones"><button class="btn sec" data-cerrar>Cerrar</button><a class="btn" href="#/ajustes/licencia" data-cerrar>Ver licencia</a></div>`, { ancho: 440 });
      return;
    }
    console.warn(e);
    toast(e.message || 'Algo salió mal. Intenta de nuevo.', 'error');
  }
}

export const clinica = () => db.leerConfig('clinica', {});
export const guardarClinica = c => db.escribirConfig('clinica', c);

export async function profesionales() {
  return (await db.todos('profesionales')).filter(p => !p.inactivo).sort((a, b) => a.nombre.localeCompare(b.nombre));
}
export async function consultorios() {
  return (await db.todos('consultorios')).sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Siguiente número consecutivo (presupuestos, recibos). */
export async function consecutivo(clave) {
  const n = (await db.leerConfig('consecutivo-' + clave, 0)) + 1;
  await db.escribirConfig('consecutivo-' + clave, n);
  return n;
}

export const opciones = (lista, sel, vacio) =>
  (vacio !== undefined ? `<option value="">${esc(vacio)}</option>` : '') +
  lista.map(o => `<option value="${esc(o.id)}" ${o.id === sel ? 'selected' : ''}>${esc(o.nombre)}</option>`).join('');

/** Saldo de un paciente: presupuestos aceptados menos pagos. */
export function saldoPaciente(presupuestos, pagos) {
  const aprobado = presupuestos.filter(p => p.estado === 'aceptado').reduce((a, p) => a + totalPresupuesto(p), 0);
  const pagado = pagos.reduce((a, p) => a + Number(p.valor || 0), 0);
  return { aprobado, pagado, saldo: aprobado - pagado };
}

export function totalPresupuesto(p) {
  const sub = (p.items || []).reduce((a, i) => a + i.cant * i.precio, 0);
  return sub - Math.round(sub * (Number(p.descuento) || 0) / 100);
}

export const ESTADOS_CITA = {
  agendada: 'Agendada', confirmada: 'Confirmada', atendida: 'Atendida', cancelada: 'Cancelada', no_asistio: 'No asistió',
};
