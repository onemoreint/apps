// Lista de pacientes, alta/edición e importación desde Excel (CSV).
import * as db from '../db.js';
import { $, esc, uid, nombreCompleto, edad, modal, toast, datosForm } from '../util.js';
import { intentar, ir } from '../comun.js';

export async function render(main, { q }) {
  const pacientes = (await db.todos('pacientes')).sort((a, b) => nombreCompleto(a).localeCompare(nombreCompleto(b)));
  main.innerHTML = `
  <div class="cabecera"><h1>Pacientes <small class="muted">${pacientes.length}</small></h1>
    <div class="fila"><button class="btn sec" id="importar">Importar Excel</button><button class="btn" id="nuevo">+ Paciente</button></div></div>
  <input type="search" id="buscar" class="buscador" placeholder="Buscar por nombre, documento o teléfono" value="${esc(q.b || '')}">
  <div id="lista"></div>`;

  const pintar = texto => {
    const t = texto.trim().toLowerCase();
    const lista = t ? pacientes.filter(p => `${nombreCompleto(p)} ${p.documento || ''} ${p.telefono || ''}`.toLowerCase().includes(t)) : pacientes;
    $('#lista').innerHTML = !pacientes.length
      ? `<div class="vacio"><h2>Aún no hay pacientes</h2><p>Crea el primero o importa tu lista desde Excel.</p></div>`
      : lista.length ? `<ul class="lista tarjeta">${lista.map(p => `<li><a class="fila-pac" href="#/paciente/${p.id}">
          <span class="avatar">${esc((p.nombres || '?')[0])}${esc((p.apellidos || '')[0] || '')}</span>
          <span class="grow"><b>${esc(nombreCompleto(p))}</b><span class="muted">${[p.documento, edad(p.nacimiento), p.telefono].filter(Boolean).map(esc).join(' · ')}</span></span>
          <span class="flecha">›</span></a></li>`).join('')}</ul>`
        : '<p class="muted">Ningún paciente coincide con la búsqueda.</p>';
  };
  pintar(q.b || '');
  $('#buscar').oninput = e => pintar(e.target.value);
  $('#nuevo').onclick = () => formPaciente({}, p => ir(`#/paciente/${p.id}`));
  $('#importar').onclick = () => importar(() => render(main, { q }));
  if (q.nuevo) formPaciente({}, p => ir(`#/paciente/${p.id}`));
}

export function formPaciente(p, alGuardar) {
  const a = p.antecedentes || {};
  const m = modal(`<h3>${p.id ? 'Editar paciente' : 'Nuevo paciente'}</h3>
  <form id="f-pac" autocomplete="off">
    <div class="grid2">
      <label>Nombres<input name="nombres" required maxlength="60" value="${esc(p.nombres || '')}"></label>
      <label>Apellidos<input name="apellidos" maxlength="60" value="${esc(p.apellidos || '')}"></label>
      <label>Tipo y número de documento<input name="documento" maxlength="30" value="${esc(p.documento || '')}" placeholder="CC 1.234.567"></label>
      <label>Fecha de nacimiento<input type="date" name="nacimiento" value="${esc(p.nacimiento || '')}"></label>
      <label>Celular / WhatsApp<input name="telefono" inputmode="tel" maxlength="20" value="${esc(p.telefono || '')}"></label>
      <label>Correo<input type="email" name="correo" maxlength="80" value="${esc(p.correo || '')}"></label>
      <label>EPS / aseguradora<input name="eps" maxlength="60" value="${esc(p.eps || '')}"></label>
      <label>Acudiente (menores)<input name="acudiente" maxlength="80" value="${esc(p.acudiente || '')}"></label>
    </div>
    <details ${p.id ? '' : 'open'}><summary>Antecedentes</summary>
      <label>Motivo de consulta<input name="motivo" maxlength="200" value="${esc(a.motivo || '')}"></label>
      <label>Alergias<input name="alergias" maxlength="200" value="${esc(a.alergias || '')}" placeholder="Ej: penicilina, látex"></label>
      <label>Medicamentos que toma<input name="medicamentos" maxlength="200" value="${esc(a.medicamentos || '')}"></label>
      <label>Enfermedades o condiciones<input name="enfermedades" maxlength="300" value="${esc(a.enfermedades || '')}" placeholder="Ej: hipertensión, diabetes, embarazo"></label>
    </details>
    <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div>
  </form>`, { ancho: 640 });
  $('#f-pac', m).onsubmit = e => {
    e.preventDefault();
    intentar(async () => {
      const d = datosForm(e.target);
      const nuevo = await db.guardar('pacientes', {
        ...p, id: p.id || uid(), nombres: d.nombres.trim(), apellidos: d.apellidos.trim(), documento: d.documento.trim(),
        nacimiento: d.nacimiento, telefono: d.telefono.trim(), correo: d.correo.trim(), eps: d.eps.trim(), acudiente: d.acudiente.trim(),
        antecedentes: { motivo: d.motivo.trim(), alergias: d.alergias.trim(), medicamentos: d.medicamentos.trim(), enfermedades: d.enfermedades.trim() },
        denticion: p.denticion || 'permanente', odo: p.odo || {},
      });
      toast('Paciente guardado');
      m.cerrar();
      alGuardar?.(nuevo);
    });
  };
}

/** Lee un CSV (Excel → Guardar como → CSV). Acepta coma o punto y coma y comillas. */
export function leerCSV(texto) {
  const limpio = texto.replace(/^﻿/, '');
  const sep = (limpio.split('\n')[0].match(/;/g) || []).length >= (limpio.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const filas = []; let fila = [], campo = '', comillas = false;
  for (let i = 0; i < limpio.length; i++) {
    const ch = limpio[i];
    if (comillas) {
      if (ch === '"' && limpio[i + 1] === '"') { campo += '"'; i++; } else if (ch === '"') comillas = false; else campo += ch;
    } else if (ch === '"') comillas = true;
    else if (ch === sep) { fila.push(campo); campo = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && limpio[i + 1] === '\n') i++; fila.push(campo); filas.push(fila); fila = []; campo = ''; }
    else campo += ch;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(c => c.trim()));
}

const sinTildes = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const COLUMNAS = { nombres: ['nombres', 'nombre'], apellidos: ['apellidos', 'apellido'], documento: ['documento', 'cedula', 'cc', 'identificacion'], telefono: ['telefono', 'celular', 'whatsapp', 'movil'], correo: ['correo', 'email', 'e-mail'], nacimiento: ['nacimiento', 'fecha de nacimiento', 'fecha nacimiento'] };

/** Convierte las filas del CSV en pacientes. La primera fila son los títulos. */
export function filasAPacientes(filas) {
  const titulos = filas[0].map(sinTildes);
  const idx = Object.fromEntries(Object.entries(COLUMNAS).map(([k, alias]) => [k, titulos.findIndex(t => alias.includes(t))]));
  if (idx.nombres < 0) throw new Error('El archivo necesita una columna llamada «Nombres» (o «Nombre»).');
  return filas.slice(1).map(f => {
    const v = k => (idx[k] >= 0 ? (f[idx[k]] || '').trim() : '');
    let nac = v('nacimiento');
    const m = nac.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (m) nac = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nac)) nac = '';
    return { nombres: v('nombres'), apellidos: v('apellidos'), documento: v('documento'), telefono: v('telefono'), correo: v('correo'), nacimiento: nac };
  }).filter(p => p.nombres);
}

function importar(alTerminar) {
  const m = modal(`<h3>Importar pacientes desde Excel</h3>
    <ol class="pasos"><li>En Excel deja una fila de títulos: <b>Nombres, Apellidos, Documento, Teléfono, Correo, Nacimiento</b> (solo «Nombres» es obligatoria).</li>
    <li>Guárdalo como <b>CSV</b> (Archivo → Guardar como → CSV UTF-8).</li><li>Elige el archivo aquí.</li></ol>
    <input type="file" accept=".csv,text/csv" id="archivo">
    <p id="res" class="muted"></p>
    <div class="acciones"><button class="btn sec" data-cerrar>Cerrar</button><button class="btn oculto" id="confirmar">Importar</button></div>`);
  let lista = [];
  $('#archivo', m).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const existentes = new Set((await db.todos('pacientes')).map(p => p.documento).filter(Boolean));
      const todos = filasAPacientes(leerCSV(await f.text()));
      lista = todos.filter(p => !p.documento || !existentes.has(p.documento));
      $('#res', m).textContent = `${todos.length} paciente(s) en el archivo${todos.length - lista.length ? `, ${todos.length - lista.length} ya existían (mismo documento) y se omiten` : ''}. Se importarán ${lista.length}.`;
      $('#confirmar', m).classList.toggle('oculto', !lista.length);
    } catch (err) { $('#res', m).textContent = err.message; }
  };
  $('#confirmar', m).onclick = () => intentar(async () => {
    for (const p of lista) await db.guardar('pacientes', { id: uid(), ...p, denticion: 'permanente', odo: {}, antecedentes: {} });
    toast(`${lista.length} paciente(s) importados`);
    m.cerrar(); alTerminar();
  });
}
