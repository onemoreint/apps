// Documentos imprimibles con el logo de la clínica. "Imprimir" también permite "Guardar como PDF".
import { esc, dinero, fechaLarga, fechaISO, nombreCompleto, edad } from './util.js';
import { svg as svgOdontograma, resumen as resumenOdo } from './odontograma.js';

function encabezado(clinica, titulo) {
  return `<header class="doc-cab">
    ${clinica.logo ? `<img src="${clinica.logo}" alt="">` : ''}
    <div><h1>${esc(clinica.nombre || 'Consultorio odontológico')}</h1>
    <p>${[clinica.nit && 'NIT/CC ' + clinica.nit, clinica.direccion, clinica.ciudad, clinica.telefono].filter(Boolean).map(esc).join(' · ')}</p></div>
    <h2>${esc(titulo)}</h2>
  </header>`;
}

function bloquePaciente(p) {
  return `<table class="doc-datos"><tr>
    <td><b>Paciente:</b> ${esc(nombreCompleto(p))}</td><td><b>Documento:</b> ${esc(p.documento || '—')}</td>
    <td><b>Edad:</b> ${esc(edad(p.nacimiento) || '—')}</td></tr>
    <tr><td><b>Teléfono:</b> ${esc(p.telefono || '—')}</td><td colspan="2"><b>Fecha:</b> ${fechaLarga(fechaISO())}</td></tr></table>`;
}

const firmas = (izq, der) => `<div class="doc-firmas"><div>${esc(izq)}</div><div>${esc(der)}</div></div>`;

function imprimir(html) {
  let zona = document.getElementById('impresion');
  if (!zona) { zona = document.createElement('div'); zona.id = 'impresion'; document.body.append(zona); }
  zona.innerHTML = `<div class="doc">${html}<footer class="doc-pie">Generado con SONRISA SMART CO · JC Soluciones Tecnológicas</footer></div>`;
  const imgs = [...zona.querySelectorAll('img')];
  Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => setTimeout(() => window.print(), 50));
}

export function presupuesto(clinica, paciente, pres, profesional) {
  const sub = pres.items.reduce((a, i) => a + i.cant * i.precio, 0);
  const desc = Math.round(sub * (Number(pres.descuento) || 0) / 100);
  imprimir(`${encabezado(clinica, `Presupuesto N.º ${pres.numero}`)}
    ${bloquePaciente(paciente)}
    <table class="doc-tabla"><thead><tr><th>Tratamiento</th><th>Pieza</th><th class="der">Cant.</th><th class="der">Valor</th><th class="der">Total</th></tr></thead>
    <tbody>${pres.items.map(i => `<tr><td>${esc(i.nombre)}</td><td>${esc(i.diente || '')}</td><td class="der">${i.cant}</td><td class="der">${dinero(i.precio)}</td><td class="der">${dinero(i.cant * i.precio)}</td></tr>`).join('')}</tbody>
    <tfoot>${desc ? `<tr><td colspan="4" class="der">Subtotal</td><td class="der">${dinero(sub)}</td></tr><tr><td colspan="4" class="der">Descuento ${pres.descuento}%</td><td class="der">−${dinero(desc)}</td></tr>` : ''}
    <tr class="total"><td colspan="4" class="der">TOTAL</td><td class="der">${dinero(sub - desc)}</td></tr></tfoot></table>
    ${paciente.odo && Object.keys(paciente.odo).length ? `<div class="doc-odo">${svgOdontograma(paciente.odo, paciente.denticion)}</div>` : ''}
    ${pres.notas ? `<p><b>Notas:</b> ${esc(pres.notas)}</p>` : ''}
    <p class="doc-nota">Presupuesto válido por ${clinica.validez || 30} días. Los valores pueden cambiar si el diagnóstico cambia durante el tratamiento.</p>
    ${firmas(profesional ? profesional.nombre : 'Profesional', 'Paciente')}`);
}

export function receta(clinica, paciente, doc, profesional) {
  imprimir(`${encabezado(clinica, 'Fórmula médica')}${bloquePaciente(paciente)}
    <div class="doc-cuerpo">${esc(doc.cuerpo).replace(/\n/g, '<br>')}</div>
    ${firmas(`${profesional?.nombre || 'Profesional'}${profesional?.registro ? ' · Reg. ' + profesional.registro : ''}`, '')}`);
}

export function consentimiento(clinica, paciente, doc, profesional) {
  imprimir(`${encabezado(clinica, doc.titulo || 'Consentimiento informado')}${bloquePaciente(paciente)}
    <div class="doc-cuerpo">${esc(doc.cuerpo).replace(/\n/g, '<br>')}</div>
    ${firmas(`Paciente o acudiente · ${nombreCompleto(paciente)}`, `${profesional?.nombre || 'Profesional'}${profesional?.registro ? ' · Reg. ' + profesional.registro : ''}`)}`);
}

export function historia(clinica, paciente, evoluciones, profesionales) {
  const nombreProf = id => profesionales.find(p => p.id === id)?.nombre || '';
  const ant = paciente.antecedentes || {};
  imprimir(`${encabezado(clinica, 'Historia clínica odontológica')}${bloquePaciente(paciente)}
    <h3>Antecedentes</h3>
    <p><b>Alergias:</b> ${esc(ant.alergias || 'Ninguna referida')}<br><b>Medicamentos:</b> ${esc(ant.medicamentos || '—')}<br>
    <b>Enfermedades:</b> ${esc(ant.enfermedades || '—')}<br><b>Motivo de consulta:</b> ${esc(ant.motivo || '—')}</p>
    <h3>Odontograma</h3><div class="doc-odo">${svgOdontograma(paciente.odo || {}, paciente.denticion)}</div>
    <p class="doc-nota">${resumenOdo(paciente.odo).map(esc).join('<br>') || 'Sin hallazgos registrados.'}</p>
    <h3>Evoluciones</h3>
    ${evoluciones.length ? evoluciones.map(e => `<div class="doc-evo"><b>${fechaLarga(e.fecha)}</b> · ${esc(nombreProf(e.profesionalId))}<br>${esc(e.procedimiento || '')}${e.nota ? '<br>' + esc(e.nota).replace(/\n/g, '<br>') : ''}</div>`).join('') : '<p>Sin evoluciones.</p>'}`);
}
