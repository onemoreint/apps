// Datos con los que arranca una clínica nueva. Los precios son de ejemplo: cada clínica pone los suyos.
import * as db from './db.js';
import { uid } from './util.js';

const TRATAMIENTOS = [
  ['valoracion', 'Valoración y diagnóstico', 50000],
  ['profilaxis', 'Profilaxis (limpieza)', 90000],
  ['detartraje', 'Detartraje (por cuadrante)', 70000],
  ['resina', 'Resina (por superficie)', 120000],
  ['sellante', 'Sellante de fosas y fisuras', 45000],
  ['exodoncia', 'Exodoncia simple', 120000],
  ['exodoncia_cordal', 'Exodoncia de cordal', 350000],
  ['endodoncia', 'Endodoncia', 450000],
  ['corona', 'Corona', 900000],
  ['blanqueamiento', 'Blanqueamiento', 600000],
  ['rx', 'Radiografía periapical', 30000],
  ['ortodoncia_control', 'Control de ortodoncia', 100000],
];

const PLANTILLAS = [
  {
    nombre: 'Consentimiento general de tratamiento odontológico',
    tipo: 'consentimiento',
    cuerpo: `Yo, {paciente}, identificado(a) con documento {documento}, autorizo a {profesional} de {clinica} a realizar el tratamiento de {tratamiento}.

Se me explicaron en lenguaje claro el diagnóstico, el procedimiento, sus beneficios, los riesgos y molestias más frecuentes (dolor, inflamación, sensibilidad, sangrado) y las alternativas, incluida la de no tratarme. Tuve la oportunidad de hacer preguntas y fueron respondidas.

Me comprometo a seguir las indicaciones y a asistir a los controles. Sé que puedo revocar este consentimiento antes del procedimiento.

Fecha: {fecha}`,
  },
  {
    nombre: 'Consentimiento para exodoncia',
    tipo: 'consentimiento',
    cuerpo: `Yo, {paciente}, identificado(a) con documento {documento}, autorizo la extracción indicada ({tratamiento}) por parte de {profesional} en {clinica}.

Entiendo que pueden presentarse dolor, inflamación, sangrado, alveolitis, lesión de piezas vecinas, comunicación con el seno maxilar (en piezas superiores) o alteración temporal de la sensibilidad. Recibí las indicaciones de cuidado posterior.

Fecha: {fecha}`,
  },
  {
    nombre: 'Consentimiento para endodoncia',
    tipo: 'consentimiento',
    cuerpo: `Yo, {paciente}, identificado(a) con documento {documento}, autorizo a {profesional} de {clinica} a realizar el tratamiento de conductos ({tratamiento}).

Se me explicó que el tratamiento busca conservar la pieza; que puede requerir varias citas; que existe riesgo de fractura de instrumentos, perforación, dolor posoperatorio o fracaso que lleve a retratamiento o extracción, y que después suele necesitarse una restauración definitiva o corona.

Fecha: {fecha}`,
  },
];

/** Carga el catálogo y las plantillas la primera vez (no necesita licencia: no son datos de pacientes). */
export async function sembrar() {
  if (await db.leerConfig('sembrado')) return;
  const d = await db.abrir();
  await new Promise((res, rej) => {
    const t = d.transaction(['tratamientos', 'plantillas', 'consultorios'], 'readwrite');
    const ahora = new Date().toISOString();
    for (const [clave, nombre, precio] of TRATAMIENTOS) t.objectStore('tratamientos').put({ id: uid(), clave, nombre, precio, creado: ahora });
    for (const p of PLANTILLAS) t.objectStore('plantillas').put({ id: uid(), ...p, creado: ahora });
    t.objectStore('consultorios').put({ id: uid(), nombre: 'Consultorio 1', creado: ahora });
    t.oncomplete = res; t.onerror = () => rej(t.error);
  });
  await db.escribirConfig('sembrado', true);
}
