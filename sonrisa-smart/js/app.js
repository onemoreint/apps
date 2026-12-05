// Arranque de la app: base de datos, licencia, rutas y menú.
import * as db from './db.js';
import * as estado from './estado.js';
import { sembrar } from './semilla.js';
import { $, $$, esc } from './util.js';
import { VENDEDOR } from './comun.js';
import * as inicio from './vistas/inicio.js';
import * as agenda from './vistas/agenda.js';
import * as pacientes from './vistas/pacientes.js';
import * as paciente from './vistas/paciente.js';
import * as ajustes from './vistas/ajustes.js';
import * as activar from './vistas/activar.js';

const RUTAS = { '': inicio, inicio, agenda, pacientes, paciente, ajustes, activar };

function leerRuta() {
  const [camino, consulta = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [nombre, ...partes] = camino.split('/').map(decodeURIComponent);
  return { nombre, partes, q: Object.fromEntries(new URLSearchParams(consulta)) };
}

export function pintarBanner() {
  const e = estado.get(), b = $('#banner');
  let html = '';
  if (e.modo === 'SIN') html = `<span>Sin licencia: puedes mirar la app, pero para registrar necesitas activarla (la demo es gratis).</span><a href="#/activar">Activar</a>`;
  else if (e.modo === 'VENCIDA') html = `<span>Tu ${esc(e.tipo.nombre.toLowerCase())} venció. Tus datos están a salvo en modo solo lectura.</span><a href="https://wa.me/${VENDEDOR.whatsapp}?text=${encodeURIComponent('Hola, quiero renovar mi licencia de SONRISA SMART (' + e.datos.id + ').')}" target="_blank" rel="noopener">Renovar</a>`;
  else if (e.diasRestantes !== null && (e.tipo.demo || e.diasRestantes <= 7)) {
    const d = e.diasRestantes;
    html = `<span>${esc(e.tipo.nombre)} · ${d === 0 ? 'vence hoy' : d === 1 ? 'queda 1 día' : `quedan ${d} días`}</span><a href="#/ajustes/licencia">${e.tipo.demo ? 'Comprar' : 'Renovar'}</a>`;
  }
  b.innerHTML = html;
  b.className = html ? (e.modo === 'ACTIVA' ? 'aviso' : 'alerta') : 'oculto';
  document.body.classList.toggle('solo-lectura', e.modo !== 'ACTIVA');
}

// Las pantallas se dibujan en fila: si se navega rápido, una no pisa a la otra a medio dibujar.
let cadena = Promise.resolve();
const navegar = () => { cadena = cadena.then(dibujar, dibujar); return cadena; };

async function dibujar() {
  const r = leerRuta();
  const vista = RUTAS[r.nombre] || inicio;
  $$('.nav a').forEach(a => a.classList.toggle('activo', a.dataset.ruta === (r.nombre === 'paciente' ? 'pacientes' : r.nombre || 'inicio')));
  const main = $('#vista');
  $$('.modal-fondo').forEach(m => m.remove()); // una ventana abierta no sigue en la pantalla siguiente
  main.scrollTop = 0; window.scrollTo(0, 0);
  try {
    await vista.render(main, r);
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="vacio"><h2>No se pudo abrir esta pantalla</h2><p>${esc(e.message)}</p><a class="btn" href="#/">Ir al inicio</a></div>`;
  }
  pintarBanner();
}

async function arrancar() {
  await db.abrir();
  await sembrar();
  await estado.cargar();
  pintarBanner();
  addEventListener('hashchange', navegar);
  addEventListener('licencia:cambio', pintarBanner);
  // Sin licencia y sin datos: la primera pantalla es la de activación.
  if (estado.get().modo === 'SIN' && !location.hash && !(await db.todos('pacientes')).length) location.hash = '#/activar';
  else navegar();
  $('#cargando')?.remove();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

arrancar().catch(e => {
  console.error(e);
  document.body.innerHTML = `<div class="vacio"><h2>No se pudo iniciar</h2><p>${esc(e.message)}</p><p>Si estás en modo incógnito, abre la app en una ventana normal.</p></div>`;
});
