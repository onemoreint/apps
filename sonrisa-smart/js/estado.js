// Estado de la licencia en este dispositivo y reglas de lo que se puede hacer.
import * as db from './db.js';
import { verificar, evaluar } from './licencia.js';
import { fechaISO } from './util.js';

let estado = { modo: 'SIN' }; // SIN | ACTIVA | VENCIDA

/**
 * Fecha "de hoy" protegida: si alguien atrasa el reloj del equipo para estirar una demo,
 * se usa la fecha más alta que la app ya vio.
 */
async function hoyProtegido() {
  const real = fechaISO();
  const vista = await db.leerConfig('ultimaFecha', real);
  const hoy = vista > real ? vista : real;
  if (hoy !== vista) await db.escribirConfig('ultimaFecha', hoy);
  return hoy;
}

export async function cargar() {
  const texto = await db.leerConfig('licencia');
  if (!texto) { estado = { modo: 'SIN' }; return estado; }
  const r = await verificar(texto);
  estado = r.ok ? evaluar(r.datos, await hoyProtegido()) : { modo: 'SIN' };
  return estado;
}

export const get = () => estado;
export const activa = () => estado.modo === 'ACTIVA';

/** Activa una licencia pegada o recibida por enlace. Lanza un error con mensaje claro si no sirve. */
export async function activar(texto) {
  const r = await verificar(texto);
  if (!r.ok) throw new Error(r.motivo);
  const ev = evaluar(r.datos, await hoyProtegido());
  if (ev.modo === 'VENCIDA') throw new Error(`Esa licencia (${ev.tipo.nombre}) venció el ${r.datos.x}. Pide una nueva para renovar.`);
  // Una demo no reemplaza a una licencia pagada que sigue activa.
  if (estado.modo === 'ACTIVA' && ev.tipo.demo && !estado.tipo.demo) {
    throw new Error('Ya tienes una licencia pagada activa; no hace falta activar una demo.');
  }
  await db.escribirConfig('licencia', r.texto);
  const historial = await db.leerConfig('licencias', []);
  historial.push({ id: r.datos.id, tipo: r.datos.t, plan: r.datos.p, activada: new Date().toISOString() });
  await db.escribirConfig('licencias', historial);
  estado = ev;
  return estado;
}

/** Sin licencia activa la app queda en solo lectura: se ve todo y se puede exportar, pero no crear ni editar. */
export function exigirEscritura(coleccion = '') {
  if (estado.modo === 'ACTIVA') return;
  const e = new Error(estado.modo === 'VENCIDA'
    ? 'Tu licencia venció. Puedes ver y exportar tus datos; para seguir registrando, renueva en Ajustes → Licencia.'
    : 'Activa una licencia (puede ser una demo gratis) para empezar a registrar.');
  e.licencia = true;
  e.coleccion = coleccion;
  throw e;
}
db.ponerGuardia(exigirEscritura);

/** Comprueba el límite del plan antes de crear un profesional o un consultorio. */
export function dentroDelPlan(tipo, cantidadActual) {
  const limite = estado.plan?.[tipo] ?? 0;
  return { ok: cantidadActual < limite, limite, plan: estado.plan?.nombre || '' };
}
