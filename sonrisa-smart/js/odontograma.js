// Odontograma por pieza (numeración FDI) y por superficie.
// Convención: rojo = hallazgo o tratamiento por hacer; azul = tratamiento realizado o existente.

const ROJO = '#E5484D', AZUL = '#2563EB', VERDE = '#12A150', GRIS = '#64748B';

/** Condiciones que se marcan en una superficie. `trat` enlaza con la clave del catálogo para el presupuesto. */
export const CONDICIONES = {
  caries: { nombre: 'Caries', color: ROJO, sup: true, porHacer: true, trat: 'resina' },
  fractura: { nombre: 'Fractura', color: '#F97316', sup: true, porHacer: true, trat: 'resina' },
  sellante_ind: { nombre: 'Sellante indicado', color: '#F59E0B', sup: true, porHacer: true, trat: 'sellante' },
  resina: { nombre: 'Resina', color: AZUL, sup: true },
  amalgama: { nombre: 'Amalgama', color: GRIS, sup: true },
  sellante: { nombre: 'Sellante', color: VERDE, sup: true },
  // Condiciones de la pieza completa
  exodoncia: { nombre: 'Extracción indicada', color: ROJO, figura: 'x', porHacer: true, trat: 'exodoncia' },
  ausente: { nombre: 'Ausente', color: AZUL, figura: 'x' },
  endodoncia_ind: { nombre: 'Endodoncia indicada', color: ROJO, figura: 'endo', porHacer: true, trat: 'endodoncia' },
  endodoncia: { nombre: 'Endodoncia', color: AZUL, figura: 'endo' },
  corona_ind: { nombre: 'Corona indicada', color: ROJO, figura: 'corona', porHacer: true, trat: 'corona' },
  corona: { nombre: 'Corona', color: AZUL, figura: 'corona' },
  implante: { nombre: 'Implante', color: AZUL, figura: 'implante' },
};

export const SUPERFICIES = { O: 'Oclusal / incisal', V: 'Vestibular', L: 'Lingual / palatino', M: 'Mesial', D: 'Distal' };

const PERMANENTES = [[18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28], [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]];
const TEMPORALES = [[55, 54, 53, 52, 51, 61, 62, 63, 64, 65], [85, 84, 83, 82, 81, 71, 72, 73, 74, 75]];

export const dientesValidos = new Set([...PERMANENTES.flat(), ...TEMPORALES.flat()].map(String));

const T = 40, PASO = 48, CENTRO = 18; // tamaño de la pieza, separación y espacio de la línea media

const esSuperior = d => [1, 2, 5, 6].includes(Math.floor(d / 10));
const ladoIzquierdo = d => [1, 4, 5, 8].includes(Math.floor(d / 10)); // se dibuja a la izquierda del odontograma

/** Qué superficie corresponde a cada zona del cuadro según el diente. */
function zonas(d) {
  const arriba = esSuperior(d) ? 'V' : 'L', abajo = esSuperior(d) ? 'L' : 'V';
  const izq = ladoIzquierdo(d) ? 'D' : 'M', der = ladoIzquierdo(d) ? 'M' : 'D';
  return {
    [arriba]: '0,0 40,0 28,12 12,12',
    [abajo]: '0,40 40,40 28,28 12,28',
    [izq]: '0,0 12,12 12,28 0,40',
    [der]: '40,0 28,12 28,28 40,40',
    O: '12,12 28,12 28,28 12,28',
  };
}

function figura(tipo, color) {
  switch (tipo) {
    case 'x': return `<path d="M3 3 L37 37 M37 3 L3 37" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
    case 'endo': return `<path d="M20 -6 L20 46" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
    case 'corona': return `<circle cx="20" cy="20" r="23" fill="none" stroke="${color}" stroke-width="3.5"/>`;
    case 'implante': return `<rect x="-3" y="-3" width="46" height="46" rx="6" fill="none" stroke="${color}" stroke-width="3.5" stroke-dasharray="5 3"/><text x="20" y="25" text-anchor="middle" font-size="12" font-weight="800" fill="${color}">IMP</text>`;
    default: return '';
  }
}

function pieza(d, x, y, marca, numeroArriba) {
  const z = zonas(d);
  const caras = Object.entries(z).map(([sup, puntos]) => {
    const c = CONDICIONES[marca?.s?.[sup]];
    return `<polygon class="sup" data-diente="${d}" data-sup="${sup}" points="${puntos}" fill="${c ? c.color : '#fff'}"><title>${d} · ${SUPERFICIES[sup]}${c ? ' · ' + c.nombre : ''}</title></polygon>`;
  }).join('');
  const total = CONDICIONES[marca?.t];
  const ny = numeroArriba ? -8 : T + 17;
  return `<g class="pieza" transform="translate(${x},${y})" data-diente="${d}">
    <text class="num" x="20" y="${ny}" text-anchor="middle">${d}</text>
    <g stroke="#94A3B8" stroke-width="1.2">${caras}</g>
    ${total ? `<g pointer-events="none">${figura(total.figura, total.color)}</g>` : ''}
  </g>`;
}

function fila(dientes, y, marcas, numeroArriba, anchoTotal) {
  const mitad = dientes.length / 2;
  const ancho = dientes.length * PASO + CENTRO;
  const x0 = (anchoTotal - ancho) / 2 + 4;
  return dientes.map((d, i) => pieza(d, x0 + i * PASO + (i >= mitad ? CENTRO : 0), y, marcas[d], numeroArriba)).join('');
}

/**
 * SVG del odontograma.
 * @param {object} marcas  { '16': { s: { O: 'caries' }, t: 'corona' } }
 * @param {'permanente'|'temporal'|'mixta'} denticion
 */
export function svg(marcas = {}, denticion = 'permanente') {
  const ancho = PERMANENTES[0].length * PASO + CENTRO + 8;
  const filas = [];
  let y = 22;
  const alto = 72;
  if (denticion !== 'temporal') { filas.push(fila(PERMANENTES[0], y, marcas, true, ancho)); y += alto; }
  if (denticion !== 'permanente') { filas.push(fila(TEMPORALES[0], y, marcas, true, ancho)); y += alto - 8; filas.push(fila(TEMPORALES[1], y, marcas, false, ancho)); y += alto; }
  if (denticion !== 'temporal') { filas.push(fila(PERMANENTES[1], y, marcas, false, ancho)); y += alto; }
  const lineaY = denticion === 'mixta' ? 22 + alto + alto - 8 - 12 : 22 + alto - 14;
  return `<svg class="odontograma" viewBox="0 0 ${ancho} ${y - 6}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Odontograma">
    <line x1="${ancho / 2}" y1="4" x2="${ancho / 2}" y2="${y - 14}" stroke="#CBD5E1" stroke-dasharray="4 4"/>
    <line x1="6" y1="${lineaY}" x2="${ancho - 6}" y2="${lineaY}" stroke="#E2E8F0"/>
    ${filas.join('')}
  </svg>`;
}

/** Aplica una herramienta sobre una pieza o superficie. Devuelve las marcas nuevas (no modifica las originales). */
export function aplicar(marcas, diente, sup, herramienta) {
  const m = structuredClone(marcas || {});
  const p = m[diente] || { s: {} };
  p.s ||= {};
  if (herramienta === 'borrar') {
    if (sup && p.s[sup]) delete p.s[sup];
    else delete p.t;
  } else {
    const c = CONDICIONES[herramienta];
    if (!c) return m;
    if (c.sup) {
      if (!sup) return m;
      p.s[sup] = p.s[sup] === herramienta ? undefined : herramienta;
      if (!p.s[sup]) delete p.s[sup];
    } else {
      p.t = p.t === herramienta ? undefined : herramienta;
      if (!p.t) delete p.t;
    }
  }
  if (!p.t && !Object.keys(p.s).length) delete m[diente];
  else m[diente] = p;
  return m;
}

/** Lista de hallazgos por hacer, para armar el presupuesto. */
export function pendientes(marcas = {}) {
  const lista = [];
  for (const [diente, p] of Object.entries(marcas)) {
    if (p.t && CONDICIONES[p.t]?.porHacer) lista.push({ diente, sup: '', cond: p.t });
    const porCond = {};
    for (const [sup, c] of Object.entries(p.s || {})) if (CONDICIONES[c]?.porHacer) (porCond[c] ||= []).push(sup);
    for (const [c, sups] of Object.entries(porCond)) lista.push({ diente, sup: sups.join(''), cond: c });
  }
  return lista.sort((a, b) => Number(a.diente) - Number(b.diente));
}

/** Resumen en texto (para el historial y el PDF). */
export function resumen(marcas = {}) {
  return Object.entries(marcas).sort((a, b) => Number(a[0]) - Number(b[0])).map(([d, p]) => {
    const partes = [];
    if (p.t) partes.push(CONDICIONES[p.t]?.nombre);
    const porCond = {};
    for (const [s, c] of Object.entries(p.s || {})) (porCond[c] ||= []).push(s);
    for (const [c, s] of Object.entries(porCond)) partes.push(`${CONDICIONES[c]?.nombre} (${s.join('')})`);
    return `${d}: ${partes.join(', ')}`;
  });
}
