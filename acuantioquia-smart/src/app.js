/* Acuantioquia Smart · Demo · Propuesta independiente de José Lugo · Datos ficticios */
(function () {
'use strict';

/* =====================================================================
   1. DATOS FICTICIOS Y REGLAS CENTRALIZADAS
   ===================================================================== */
const STORE_KEY = 'acuantioquia-smart-demo';
const STORE_VERSION = 6;
const TZ = 'America/Bogota';
const MIN = 60000;

const SECTORS = [
  { id: 'mirador', name: 'Mirador Demo' },
  { id: 'centro', name: 'Centro Demo' },
  { id: 'palmas', name: 'Las Palmas Demo' },
  { id: 'altoverde', name: 'Alto Verde Demo' },
  { id: 'parque', name: 'Parque Demo' },
  { id: 'rioclaro', name: 'Río Claro Demo' }
];
const REFERENCES = ['Entrada del conjunto', 'Esquina del parque', 'Frente a la portería', 'Junto a la cancha'];
const AGENTS = [
  { id: 'laura', name: 'Laura R.' },
  { id: 'andres', name: 'Andrés M.' },
  { id: 'camila', name: 'Camila S.' }
];
const TYPES = {
  fuga: 'Daño o fuga',
  sin_agua: 'Sin servicio',
  reconexion: 'Reconexión',
  pqrsd: 'PQRSD',
  comercial: 'Proyecto urbanístico',
  factura: 'Facturación',
  consulta: 'Consulta general'
};
const STATUS = { recibido: 'Recibido', asignado: 'Asignado', en_gestion: 'En gestión', resuelto: 'Resuelto' };
const CONTRACTS = {
  'DEMO-101': { holder: 'Usuario Demo', period: 'Noviembre de 2026', due: '20 de diciembre de 2026', amount: 48500, address: 'Mirador Demo · Torre de ejemplo' },
  'DEMO-202': { holder: 'Usuario Demo 2', period: 'Noviembre de 2026', due: '20 de diciembre de 2026', amount: 0, address: 'Centro Demo · Local de ejemplo' }
};

function noticeData(now) {
  const day = 24 * 60 * MIN;
  return [
    { sector: 'rioclaro', state: 'programado', title: 'Mantenimiento programado de red (ejemplo)', when: now + day, window: '8:00 a. m. a 2:00 p. m.',
      details: 'Ejemplo de suspensión parcial mientras se cambia una válvula. Se recomienda almacenar agua con anticipación. Información ficticia.' },
    { sector: 'centro', state: 'en-curso', title: 'Lavado de tanque de ejemplo', when: now - 2 * 60 * MIN, window: 'Hoy, durante la mañana',
      details: 'Puede presentarse baja presión en pisos altos mientras termina el lavado. Información ficticia.' },
    { sector: 'altoverde', state: 'finalizado', title: 'Ajuste de presión finalizado', when: now - day, window: 'Ayer',
      details: 'El ajuste terminó y el servicio funciona con normalidad. Información ficticia.' }
  ];
}
const NOTICE_STATE = { programado: 'Programado', 'en-curso': 'En curso', finalizado: 'Finalizado' };

/* Ocho casos ficticios. ago: minutos desde la creación. reply.after: minutos hasta la 1.ª respuesta humana. */
const SEEDS = [
  { id: 'AQ-DEMO-0901', type: 'fuga', title: 'Fuga en Centro Demo', sector: 'centro', reference: 'Esquina del parque', priority: 'alta', status: 'en_gestion', agent: 'laura', ago: 190, channel: 'AQUA',
    user: 'Sale agua de la acera en la esquina del parque.', reply: { after: 12, text: 'Recibimos tu reporte. Una cuadrilla de ejemplo quedó asignada para revisión. Te contaremos aquí cualquier novedad.' },
    note: 'Verificar si coincide con el lavado de tanque del sector.' },
  { id: 'AQ-DEMO-0902', type: 'sin_agua', title: 'Sin agua en Las Palmas Demo', sector: 'palmas', reference: 'Junto a la cancha', priority: 'normal', status: 'asignado', agent: 'andres', ago: 150, channel: 'AQUA',
    user: 'Desde la mañana no llega el agua.' },
  { id: 'AQ-DEMO-0903', type: 'pqrsd', title: 'Reclamo · Facturación', sector: 'altoverde', reference: '', priority: 'normal', status: 'resuelto', agent: 'camila', ago: 26 * 60, channel: 'Portal',
    user: 'Reclamo de prueba sobre un cobro de la factura.', reply: { after: 40, text: 'Revisamos el cobro de ejemplo y te explicamos el detalle del consumo del periodo.' },
    resolution: 'Se explicó el consumo del periodo y el usuario quedó conforme.', resolvedAfter: 300 },
  { id: 'AQ-DEMO-0904', type: 'reconexion', title: 'Reconexión · DEMO-101', sector: 'mirador', reference: 'Contrato DEMO-101', priority: 'normal', status: 'recibido', agent: null, ago: 45, channel: 'AQUA',
    user: 'Necesito reconexión del servicio.' },
  { id: 'AQ-DEMO-0905', type: 'comercial', title: 'Urbanización residencial · Acueducto y alcantarillado', sector: 'rioclaro', reference: 'Proyecto de ejemplo', priority: 'normal', status: 'en_gestion', agent: 'laura', ago: 5 * 60, channel: 'Portal',
    user: 'Necesito servicio para una urbanización.', reply: { after: 25, text: 'Gracias. Te compartiremos la lista de requisitos de ejemplo para la consulta de disponibilidad.' } },
  { id: 'AQ-DEMO-0906', type: 'fuga', title: 'Alcantarillado rebosado en Parque Demo', sector: 'parque', reference: 'Frente a la portería', priority: 'alta', status: 'recibido', agent: null, ago: 20, channel: 'AQUA',
    user: 'El alcantarillado se está rebosando frente a la portería.' },
  { id: 'AQ-DEMO-0907', type: 'consulta', title: 'Horario de recolección de aseo', sector: 'centro', reference: '', priority: 'normal', status: 'resuelto', agent: 'andres', ago: 30 * 60, channel: 'AQUA',
    user: '¿Qué días pasa el carro de la basura?', reply: { after: 8, text: 'En el sector de ejemplo la recolección es lunes, miércoles y viernes.' },
    resolution: 'Se informó el horario de recolección de ejemplo.', resolvedAfter: 20 },
  { id: 'AQ-DEMO-0908', type: 'factura', title: 'Consulta de saldo', sector: 'palmas', reference: 'Contrato de ejemplo', priority: 'normal', status: 'en_gestion', agent: 'camila', ago: 70, channel: 'AQUA',
    user: 'No entiendo el valor de mi factura.', reply: { after: 18, text: 'Con gusto. ¿Quieres que revisemos el consumo de los últimos tres periodos de ejemplo?' } }
];

const REPLY_TEMPLATES = [
  'Recibimos tu reporte y ya lo estamos revisando.',
  'Una cuadrilla de ejemplo quedó asignada para la revisión.',
  '¿Puedes confirmar el punto de referencia con otra opción de ejemplo?'
];
const TRY_PHRASES = ['Hay una fuga frente a mi casa', '¿Cuánto debo?', 'Quiero pagar', 'No tengo agua', 'Necesito reconexión', 'Quiero poner una queja', '¿Cómo va mi caso?', 'Necesito servicio para una urbanización', 'Asesor'];

/* =====================================================================
   2. UTILIDADES
   ===================================================================== */
let _uid = 0;
const uid = () => 'm' + Date.now().toString(36) + (++_uid).toString(36);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
const sectorName = (id) => (SECTORS.find((s) => s.id === id) || { name: id || '—' }).name;
const agentName = (id) => (AGENTS.find((a) => a.id === id) || { name: 'Sin asignar' }).name;
const money = (n) => '$' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(n) + ' COP';
const fmtDT = (ms) => new Intl.DateTimeFormat('es-CO', { timeZone: TZ, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(ms);
const fmtTime = (ms) => new Intl.DateTimeFormat('es-CO', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(ms);
const fmtDate = (ms) => new Intl.DateTimeFormat('es-CO', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(ms);
const fmtDay = (ms) => new Intl.DateTimeFormat('es-CO', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(ms);
function fmtDur(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60), r = m % 60;
  if (h < 24) return h + ' h' + (r ? ' ' + String(r).padStart(2, '0') + ' min' : '');
  const d = Math.floor(h / 24);
  return d + ' d ' + (h % 24) + ' h';
}
const rel = (ms) => { const d = Date.now() - ms; return d < MIN ? 'ahora' : 'hace ' + fmtDur(d); };
const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const lower1 = (s) => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;

const NS = 'http://www.w3.org/2000/svg';
function icon(name, cls) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'ico ' + (cls || ''));
  svg.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(NS, 'use');
  u.setAttribute('href', '#i-' + name);
  svg.appendChild(u);
  return svg;
}
/* Crea elementos con texto seguro: nunca se usa innerHTML con datos. */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k of Object.keys(attrs)) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) {
    if (c == null || c === false) continue;
    el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
const $ = (s) => document.querySelector(s);

/* =====================================================================
   3. ESTADO Y PERSISTENCIA (solo estado de la demo, clave propia y versión)
   ===================================================================== */
function buildSeed(s, now) {
  const created = now - s.ago * MIN;
  const c = {
    id: s.id, type: s.type, title: s.title, sector: s.sector, reference: s.reference, priority: s.priority,
    status: s.status, agent: s.agent, channel: s.channel, createdAt: created, firstHumanAt: null,
    resolvedAt: null, resolution: '', handoff: false, linkedChat: false, draftKey: null,
    messages: [
      { id: uid(), from: 'user', text: s.user, at: created },
      { id: uid(), from: 'aqua', text: 'Caso de prueba ' + s.id + ' creado. Un asesor lo revisará.', at: created + 15000 }
    ],
    notes: [],
    timeline: [{ at: created, text: 'Caso creado desde ' + s.channel, internal: false }]
  };
  if (s.agent) c.timeline.push({ at: created + 4 * MIN, text: 'Tomado por ' + agentName(s.agent), internal: true },
    { at: created + 4 * MIN, text: 'Estado: Asignado', internal: false });
  if (s.reply) {
    const at = created + s.reply.after * MIN;
    c.messages.push({ id: uid(), from: 'agent', agent: s.agent, text: s.reply.text, at });
    c.firstHumanAt = at;
    c.timeline.push({ at, text: 'Respuesta de ' + agentName(s.agent), internal: false }, { at, text: 'Estado: En gestión', internal: false });
  }
  if (s.note) c.notes.push({ id: uid(), text: s.note, at: created + (s.reply ? s.reply.after + 2 : 6) * MIN, agent: s.agent });
  if (s.note) c.timeline.push({ at: created + (s.reply ? s.reply.after + 2 : 6) * MIN, text: 'Nota interna de ' + agentName(s.agent), internal: true });
  if (s.status === 'resuelto') {
    c.resolvedAt = created + s.resolvedAfter * MIN;
    c.resolution = s.resolution;
    c.timeline.push({ at: c.resolvedAt, text: 'Resuelto: ' + s.resolution, internal: false });
  }
  c.timeline.sort((a, b) => a.at - b.at);
  return c;
}

function initialState(keepSig) {
  const now = Date.now();
  return {
    v: STORE_VERSION,
    seq: 1000,
    rseq: 500,
    cases: SEEDS.map((s) => buildSeed(s, now)),
    billing: { 'DEMO-101': { balance: 48500, receipt: null }, 'DEMO-202': { balance: 0, receipt: null } },
    chat: { log: [], step: 'menu', ctx: { stack: [] }, misses: 0, activeCaseId: null, lastSeen: now },
    panel: { actingAs: 'laura', selected: null, seenCount: SEEDS.length },
    gallery: galleryInitial(),
    sig: keepSig || { name: 'José Lugo', role: 'Consultor en automatización y desarrollo web · La Estrella, Antioquia', phone: '', email: '' }
  };
}

let storageOK = true;
let S;
function load() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.v === STORE_VERSION && Array.isArray(data.cases) && data.gallery) return data;
    }
  } catch (e) { storageOK = false; }
  return initialState();
}
function save() {
  if (!storageOK) return;
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { storageOK = false; }
}

/* =====================================================================
   4. REGLAS DE NEGOCIO (casos, pagos, métricas)
   ===================================================================== */
const findCase = (id) => S.cases.find((c) => c.id === id);
function nextCode() {
  let code;
  do { S.seq += 1; code = 'AQ-DEMO-' + String(S.seq).padStart(4, '0'); } while (findCase(code));
  return code;
}
function toChat(c, entry) {
  if (c.linkedChat) S.chat.log.push(Object.assign({ id: uid(), at: Date.now() }, entry));
}
function setStatus(c, status, at) {
  if (c.status === status) return;
  c.status = status;
  c.timeline.push({ at: at || Date.now(), text: 'Estado: ' + STATUS[status], internal: false });
  toChat(c, { from: 'system', text: 'Tu caso ' + c.id + ' ahora está: ' + STATUS[status] });
}

/* Crea un caso. Es idempotente por draftKey: confirmar dos veces no duplica. */
function createCase(data) {
  if (data.draftKey) {
    const dup = S.cases.find((c) => c.draftKey === data.draftKey);
    if (dup) return { c: dup, duplicate: true };
  }
  const now = Date.now();
  const c = {
    id: nextCode(), type: data.type, title: data.title, sector: data.sector || '', reference: data.reference || '',
    priority: data.priority || 'normal', status: 'recibido', agent: null, channel: data.channel || 'AQUA',
    createdAt: now, firstHumanAt: null, resolvedAt: null, resolution: '', handoff: !!data.handoff,
    linkedChat: !!data.linkedChat, draftKey: data.draftKey || null,
    messages: (data.messages || []).map((m) => ({ id: uid(), from: m.from, text: m.text, at: m.at || now })),
    notes: [],
    timeline: [{ at: now, text: 'Caso creado desde ' + (data.channel || 'AQUA'), internal: false }]
  };
  if (c.priority === 'alta') c.timeline.push({ at: now, text: 'Marcado como prioritario por posible riesgo', internal: true });
  S.cases.push(c);
  return { c, duplicate: false };
}

function takeCase(id, agent) {
  const c = findCase(id); if (!c) return;
  const prev = c.agent;
  c.agent = agent;
  c.timeline.push({ at: Date.now(), text: (prev ? 'Reasignado de ' + agentName(prev) + ' a ' : 'Tomado por ') + agentName(agent), internal: true });
  if (!prev) toChat(c, { from: 'system', text: 'Un asesor tomó tu caso ' + c.id + '.' });
  if (c.status === 'recibido') setStatus(c, 'asignado');
}
function replyCase(id, agent, text) {
  const c = findCase(id); text = String(text || '').trim();
  if (!c || !text) return false;
  if (!c.agent) takeCase(id, agent);
  const now = Date.now();
  c.messages.push({ id: uid(), from: 'agent', agent, text, at: now });
  if (!c.firstHumanAt) c.firstHumanAt = now;
  c.timeline.push({ at: now, text: 'Respuesta de ' + agentName(agent), internal: false });
  toChat(c, { from: 'agent', agent, text, caseId: c.id });
  if (c.status === 'recibido' || c.status === 'asignado') setStatus(c, 'en_gestion');
  return true;
}
function noteCase(id, agent, text) {
  const c = findCase(id); text = String(text || '').trim();
  if (!c || !text) return false;
  c.notes.push({ id: uid(), text, at: Date.now(), agent });
  c.timeline.push({ at: Date.now(), text: 'Nota interna de ' + agentName(agent), internal: true });
  return true; // nunca se copia al chat del usuario
}
function resolveCase(id, agent, summary) {
  const c = findCase(id); summary = String(summary || '').trim();
  if (!c || summary.length < 5) return false;
  if (!c.agent) takeCase(id, agent);
  c.resolution = summary; c.resolvedAt = Date.now();
  c.status = 'resuelto';
  c.timeline.push({ at: c.resolvedAt, text: 'Resuelto: ' + summary, internal: false });
  toChat(c, { from: 'system', text: 'Tu caso ' + c.id + ' fue resuelto.' });
  toChat(c, { from: 'agent', agent: c.agent, text: 'Resumen de la solución: ' + summary, caseId: c.id });
  return true;
}
function reopenCase(id, agent) {
  const c = findCase(id); if (!c || c.status !== 'resuelto') return false;
  c.resolvedAt = null;
  c.timeline.push({ at: Date.now(), text: 'Reabierto por ' + agentName(agent), internal: true });
  setStatus(c, c.agent ? 'en_gestion' : 'recibido');
  return true;
}
function payInvoice(contract) {
  const b = S.billing[contract];
  if (!b) return { error: true };
  if (b.balance === 0) return { already: true, receipt: b.receipt };
  S.rseq += 1;
  const amount = b.balance;
  b.balance = 0;
  b.receipt = { code: 'COMP-DEMO-' + S.rseq, amount, at: Date.now(), contract };
  return { ok: true, receipt: b.receipt };
}
function median(arr) {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b), m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
/* Mediana hasta la 1.ª respuesta humana: excluye respuestas automáticas y casos sin respuesta. */
function computeMetrics(cases) {
  const open = cases.filter((c) => c.status !== 'resuelto');
  const waits = cases.filter((c) => c.firstHumanAt).map((c) => c.firstHumanAt - c.createdAt);
  return {
    open: open.length,
    priorityPending: open.filter((c) => c.priority === 'alta').length,
    resolved: cases.length - open.length,
    median: median(waits),
    n: waits.length
  };
}
const sortCases = (list) => list.slice().sort((a, b) => {
  const ra = a.status === 'resuelto' ? 1 : 0, rb = b.status === 'resuelto' ? 1 : 0;
  if (ra !== rb) return ra - rb;
  const pa = a.priority === 'alta' ? 0 : 1, pb = b.priority === 'alta' ? 0 : 1;
  if (pa !== pb) return pa - pb;
  return a.createdAt - b.createdAt; // más antiguo primero
});
function parseCode(t) {
  const m = String(t).toUpperCase().replace(/[^A-Z0-9]/g, ' ').match(/(?:AQ\s*DEMO\s*)?(\d{3,4})\b/);
  return m ? 'AQ-DEMO-' + m[1].padStart(4, '0') : null;
}

/* =====================================================================
   5. AQUA · MÁQUINA DE ESTADOS CON REGLAS LOCALES
   ===================================================================== */
const RX = {
  cancel: /\b(cancelar|cancela|cancelo|salir|olvidalo)\b/,
  back: /\b(volver|atras|regresar|devolver)\b/,
  menu: /^(menu|inicio|menu principal|volver al menu)$/,
  human: /\b(asesor|asesora|humano|persona|agente|operador|hablar con alguien)\b/,
  emergency: /\b(peligro|emergencia|inunda\w*|hundimiento|socavon|herid\w*|electric\w*|cable|derrumbe|arrastr\w*|riesgo|accidente|crater)\b/,
  greet: /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|saludos)\b/,
  thanks: /^(gracias|muchas gracias|ok gracias|listo gracias)\b/
};
const INTENTS = [
  ['seguimiento', /(como va|mi caso|mi solicitud|seguimiento|consultar solicitud|consultar estado|estado de|radicado|aq\s?-?\s?demo|\bcodigo\b)/],
  ['pago', /\b(pagar|pago|pagos|simular pago|abonar)\b/],
  ['sin_agua', /(no tengo agua|sin agua|no hay agua|no llega (el )?agua|no me llega|sin servicio|se fue el agua|cortaron el agua|no sale agua)/],
  ['fuga', /(fuga|se rompio|rompio|rota|roto|tubo|tuberia|dano|escape|chorro|alcantarill|rebos|botando agua|sale agua|reportar)/],
  ['reconexion', /(reconex|reconect|me cortaron|restablecer el servicio)/],
  ['factura', /(cuanto debo|factura|saldo|deuda|recibo|cuanto pago|valor a pagar)/],
  ['pqrsd', /\b(queja|quejas|reclamo|reclamar|pqr|pqrs|pqrsd|peticion|sugerencia|denuncia|felicitar)\b/],
  ['comercial', /(urbaniz|proyecto|constructor|factibilidad|disponibilidad|lote|edificio nuevo|conjunto nuevo|viviendas)/]
];
function detectIntent(t) {
  for (const [name, rx] of INTENTS) if (rx.test(t)) return name;
  return null;
}
const INTENT_LABEL = { fuga: 'Reportar un daño', sin_agua: 'Sin servicio de agua', factura: 'Consultar factura', pago: 'Simular pago', reconexion: 'Reconexión', pqrsd: 'PQRSD', comercial: 'Proyecto urbanístico', seguimiento: 'Consultar solicitud', asesor: 'Hablar con un asesor' };
/* Lee un texto como lo haría un clasificador: intención, riesgo, sector y confianza. Todo es local y por reglas. */
function analyze(text) {
  const t = norm(text);
  if (!t) return null;
  const intent = RX.human.test(t) ? 'asesor' : detectIntent(t);
  const risk = RX.emergency.test(t);
  const sector = matchSectorSafe(t);
  const words = t.split(' ').length;
  const confidence = !intent ? null : words <= 8 ? 'alta' : 'media';
  return { intent, label: intent ? INTENT_LABEL[intent] : null, risk, sector, confidence };
}
function matchSectorSafe(t) { try { return matchSector(t); } catch (e) { return null; } }
const MENU_QUICK = ['Consultar factura', 'Simular pago', 'Reportar un daño', 'No tengo agua', 'Necesito reconexión', 'Poner una queja', 'Consultar solicitud', 'Proyecto urbanístico', 'Hablar con un asesor'];

const chat = () => S.chat;
function say(text, card) { chat().log.push({ id: uid(), from: 'aqua', text, card: card || null, at: Date.now() }); }
function card(type, data) { chat().log.push({ id: uid(), from: 'card', card: { type, data }, at: Date.now() }); }
function sys(text) { chat().log.push({ id: uid(), from: 'system', text, at: Date.now() }); }
function matchSector(t) {
  for (const s of SECTORS) { const n = norm(s.name); const key = n.replace(' demo', ''); if (t.includes(key) || t === n) return s.id; }
  return null;
}
function activeCase() { const id = chat().activeCaseId; return id ? findCase(id) : null; }
function transcriptFrom(idx) {
  return chat().log.slice(idx).filter((m) => (m.from === 'user' || m.from === 'aqua') && m.text).map((m) => ({ from: m.from, text: m.text, at: m.at }));
}

/* Pasos del flujo: prompt() muestra la pregunta, quick() las opciones, handle() procesa. */
const STEPS = {
  menu: {
    prompt() { say('¿Qué necesitas hacer? Escríbelo con tus palabras o elige una opción.'); },
    quick: () => MENU_QUICK,
    handle: (t) => false
  },
  factura_contract: {
    prompt() { say('¿Qué contrato quieres consultar? Elige un contrato de ejemplo.'); },
    quick: () => ['DEMO-101', 'DEMO-202'],
    handle(t) {
      const k = t.includes('202') ? 'DEMO-202' : t.includes('101') ? 'DEMO-101' : null;
      if (!k) return false;
      chat().ctx.contract = k;
      const b = S.billing[k];
      say(b.balance > 0 ? 'Esta es la factura de ejemplo del contrato ' + k + '.' : 'El contrato ' + k + ' está al día en la demo.');
      card('invoice', { contract: k });
      goTo('factura_after', true);
      return true;
    }
  },
  factura_after: {
    prompt() {},
    quick: () => (S.billing[chat().ctx.contract || 'DEMO-101'].balance > 0 ? ['Simular pago', 'Imprimir factura', 'Menú'] : ['Imprimir factura', 'Menú']),
    handle(t) {
      if (/imprim/.test(t)) { printInvoice(chat().ctx.contract || 'DEMO-101'); say('Abrí la impresión de la factura con marca de agua DEMO.'); return true; }
      return false;
    }
  },
  pago_confirm: {
    prompt() {
      const k = chat().ctx.contract || 'DEMO-101';
      const b = S.billing[k];
      if (b.balance === 0) {
        say('La factura del contrato ' + k + ' ya no tiene saldo pendiente en la demo. No es necesario pagar de nuevo.');
        if (b.receipt) card('receipt', { contract: k });
        chat().step = 'menu_after';
        return;
      }
      say('Este es el resumen del pago simulado. No se piden datos bancarios ni se mueve dinero real.');
      card('paysummary', { contract: k });
    },
    quick: () => (S.billing[chat().ctx.contract || 'DEMO-101'].balance > 0 ? ['Confirmar pago simulado', 'Cancelar'] : ['Menú']),
    handle(t) {
      if (!/(confirm|pagar|si\b|^si$|dale|listo)/.test(t)) return false;
      doPay();
      return true;
    }
  },
  fuga_sector: {
    prompt() {
      const ctx = chat().ctx;
      say('Este simulador no avisa a la empresa. Si hay peligro inmediato, busca ayuda por los canales oficiales de emergencia. Para probar el reporte, elige un sector de ejemplo.');
      ctx.emergencyShown = true;
    },
    quick: () => SECTORS.map((s) => s.name),
    handle(t) { const s = matchSector(t); if (!s) return false; chat().ctx.sector = s; goTo('fuga_ref'); return true; }
  },
  fuga_ref: {
    prompt() { say(chat().ctx.dmg === 'fuga' ? '¿En qué punto se observa la fuga?' : '¿En qué punto se observa el daño?'); },
    quick: () => REFERENCES,
    handle(t, raw) { chat().ctx.reference = canonicalRef(t, raw); goTo('fuga_confirm'); return true; }
  },
  fuga_confirm: {
    prompt() {
      const ctx = chat().ctx;
      say(cap(ctx.dmgLabel) + ' en ' + sectorName(ctx.sector) + ', ' + lower1(ctx.reference) + '. ¿Confirmas la creación del caso de prueba?');
    },
    quick: () => ['Confirmar', 'Corregir'],
    handle(t) {
      if (/corregir|cambiar/.test(t)) { goBack(); return true; }
      if (!/(confirm|^si\b|^si$|dale|ok|listo|crear)/.test(t)) return false;
      const ctx = chat().ctx;
      finishCase({ type: 'fuga', priority: 'alta', title: cap(ctx.dmgLabel) + ' en ' + sectorName(ctx.sector), sector: ctx.sector, reference: ctx.reference });
      return true;
    }
  },
  sinagua_sector: {
    prompt() { say('Revisemos los avisos de servicio. ¿En qué sector de ejemplo estás?'); },
    quick: () => SECTORS.map((s) => s.name),
    handle(t) {
      const s = matchSector(t); if (!s) return false;
      chat().ctx.sector = s;
      const active = noticeData(Date.now()).filter((n) => n.sector === s && n.state !== 'finalizado');
      if (active.length) {
        say('Encontré un aviso para ' + sectorName(s) + ':');
        card('notice', { sector: s });
        say('¿Quieres crear un reporte de todas formas?');
      } else {
        say('No hay avisos activos para ' + sectorName(s) + ' en esta demo. No puedo determinar la causa. ¿Quieres crear un reporte para que lo revise un asesor?');
      }
      goTo('sinagua_offer', true);
      return true;
    }
  },
  sinagua_offer: {
    prompt() {},
    quick: () => ['Sí, crear reporte', 'No, gracias'],
    handle(t) {
      if (/^no\b/.test(t)) { say('Entendido. Si el servicio no se normaliza, puedes volver a escribirme.'); resetToMenu(true); return true; }
      if (/(^si\b|crear|reporte|dale|ok)/.test(t)) { goTo('sinagua_ref'); return true; }
      return false;
    }
  },
  sinagua_ref: {
    prompt() { say('¿Qué punto de referencia de ejemplo usamos?'); },
    quick: () => REFERENCES,
    handle(t, raw) { chat().ctx.reference = canonicalRef(t, raw); goTo('sinagua_confirm'); return true; }
  },
  sinagua_confirm: {
    prompt() { const c = chat().ctx; say('Sin agua en ' + sectorName(c.sector) + ', ' + lower1(c.reference) + '. ¿Confirmas la creación del caso de prueba?'); },
    quick: () => ['Confirmar', 'Corregir'],
    handle(t) {
      if (/corregir|cambiar/.test(t)) { goBack(); return true; }
      if (!/(confirm|^si\b|^si$|dale|ok|crear)/.test(t)) return false;
      const c = chat().ctx;
      finishCase({ type: 'sin_agua', priority: 'normal', title: 'Sin agua en ' + sectorName(c.sector), sector: c.sector, reference: c.reference });
      return true;
    }
  },
  reconexion_contract: {
    prompt() { say('Puedo crear una solicitud de reconexión para revisión humana. ¿Qué contrato de ejemplo usamos?'); },
    quick: () => ['DEMO-101', 'DEMO-202'],
    handle(t) {
      const k = t.includes('202') ? 'DEMO-202' : t.includes('101') ? 'DEMO-101' : null;
      if (!k) return false; chat().ctx.contract = k; goTo('reconexion_confirm'); return true;
    }
  },
  reconexion_confirm: {
    prompt() { say('Crearé una solicitud de reconexión del contrato ' + chat().ctx.contract + ' para que la revise una persona. Esta demo no confirma la reconexión ni da plazos. ¿Confirmas?'); },
    quick: () => ['Confirmar', 'Corregir'],
    handle(t) {
      if (/corregir|cambiar/.test(t)) { goBack(); return true; }
      if (!/(confirm|^si\b|^si$|dale|ok|crear)/.test(t)) return false;
      const k = chat().ctx.contract;
      finishCase({ type: 'reconexion', priority: 'normal', title: 'Reconexión · ' + k, sector: k === 'DEMO-101' ? 'mirador' : 'centro', reference: 'Contrato ' + k },
        'Solicitud de prueba {id} creada para revisión humana. No confirma la reconexión ni un plazo.');
      return true;
    }
  },
  pqrsd_type: {
    prompt() { say('¿Qué tipo de PQRSD quieres radicar? Es un trámite de prueba, sin validez oficial.'); },
    quick: () => ['Petición', 'Queja', 'Reclamo', 'Sugerencia', 'Denuncia'],
    handle(t) {
      const map = { peticion: 'Petición', queja: 'Queja', reclamo: 'Reclamo', sugerencia: 'Sugerencia', denuncia: 'Denuncia' };
      const k = Object.keys(map).find((x) => t.includes(x)); if (!k) return false;
      chat().ctx.pq = map[k]; goTo('pqrsd_topic'); return true;
    }
  },
  pqrsd_topic: {
    prompt() { say('¿Sobre qué tema?'); },
    quick: () => ['Facturación', 'Calidad del servicio', 'Atención recibida', 'Aseo y recolección'],
    handle(t) {
      const opts = ['Facturación', 'Calidad del servicio', 'Atención recibida', 'Aseo y recolección'];
      const o = opts.find((x) => t.includes(norm(x).split(' ')[0])); if (!o) return false;
      chat().ctx.topic = o; goTo('pqrsd_confirm'); return true;
    }
  },
  pqrsd_confirm: {
    prompt() { const c = chat().ctx; say('Resumen: ' + c.pq + ' sobre ' + lower1(c.topic) + '. ¿Confirmas el radicado de prueba?'); },
    quick: () => ['Confirmar', 'Corregir'],
    handle(t) {
      if (/corregir|cambiar/.test(t)) { goBack(); return true; }
      if (!/(confirm|^si\b|^si$|dale|ok|radicar)/.test(t)) return false;
      const c = chat().ctx;
      finishCase({ type: 'pqrsd', priority: 'normal', title: c.pq + ' · ' + c.topic, sector: '', reference: '' },
        'Código de prueba {id} emitido. Carece de validez oficial: es solo una demostración.');
      return true;
    }
  },
  comercial_service: {
    prompt() { say('Para proyectos urbanísticos, ¿qué servicio necesitas?'); },
    quick: () => ['Acueducto', 'Alcantarillado', 'Aseo', 'Los tres servicios'],
    handle(t) {
      const o = ['Acueducto', 'Alcantarillado', 'Aseo', 'Los tres servicios'].find((x) => t.includes(norm(x).split(' ').pop()));
      if (!o) return false; chat().ctx.service = o; goTo('comercial_type'); return true;
    }
  },
  comercial_type: {
    prompt() { say('¿Qué tipo de proyecto es?'); },
    quick: () => ['Urbanización residencial', 'Proyecto comercial', 'Vivienda individual'],
    handle(t) {
      const o = ['Urbanización residencial', 'Proyecto comercial', 'Vivienda individual'].find((x) => t.includes(norm(x).split(' ')[0]) || t.includes(norm(x).split(' ')[1]));
      if (!o) return false; chat().ctx.ptype = o; goTo('comercial_confirm'); return true;
    }
  },
  comercial_confirm: {
    prompt() { const c = chat().ctx; say('Resumen: ' + c.ptype + ', servicio de ' + lower1(c.service) + '. ¿Creo el caso comercial de prueba?'); },
    quick: () => ['Confirmar', 'Corregir'],
    handle(t) {
      if (/corregir|cambiar/.test(t)) { goBack(); return true; }
      if (!/(confirm|^si\b|^si$|dale|ok|crear)/.test(t)) return false;
      const c = chat().ctx;
      finishCase({ type: 'comercial', priority: 'normal', title: c.ptype + ' · ' + c.service, sector: 'rioclaro', reference: 'Proyecto de ejemplo' },
        'Caso comercial de prueba {id} creado. Un asesor comercial lo revisará.');
      return true;
    }
  },
  seguimiento_code: {
    prompt() { say('Escribe el código de tu solicitud, por ejemplo AQ-DEMO-0901.'); },
    quick() {
      const q = [];
      const a = activeCase(); if (a) q.push(a.id);
      ['AQ-DEMO-0901', 'AQ-DEMO-0903'].forEach((x) => { if (!q.includes(x)) q.push(x); });
      return q;
    },
    handle(t, raw) {
      const code = parseCode(raw);
      if (!code && detectIntent(t) && detectIntent(t) !== 'seguimiento') return false;
      if (!code) { say('No reconozco un código en ese mensaje. Usa el formato AQ-DEMO-0000.'); return true; }
      showTracking(code);
      return true;
    }
  },
  case_after: {
    prompt() {},
    quick: () => ['Consultar estado', 'Hablar con un asesor', 'Menú'],
    handle(t) {
      if (/(confirm|^si$)/.test(t)) { const a = activeCase(); say('El caso ' + (a ? a.id : '') + ' ya fue creado. No lo dupliqué.'); return true; }
      if (/consultar estado|^estado$/.test(t)) { const a = activeCase(); if (a) showTracking(a.id); return true; }
      return false;
    }
  },
  waiting: {
    prompt() {},
    quick: () => ['Consultar estado', 'Menú'],
    handle(t, raw) {
      if (/consultar estado|^estado$|como va/.test(t)) { const a = activeCase(); if (a) showTracking(a.id); return true; }
      if (detectIntent(t) && detectIntent(t) !== 'seguimiento') return false; // permite iniciar otro trámite
      const a = activeCase();
      if (!a) return false;
      a.messages.push({ id: uid(), from: 'user', text: raw, at: Date.now() });
      a.timeline.push({ at: Date.now(), text: 'Nuevo mensaje del usuario', internal: false });
      sys('Mensaje agregado al caso ' + a.id + '. El asesor lo verá en la bandeja.');
      return true;
    }
  },
  menu_after: { prompt() {}, quick: () => ['Menú'], handle: () => false }
};

function canonicalRef(t, raw) {
  const r = REFERENCES.find((x) => norm(x) === t || t.includes(norm(x)));
  return r || cap(String(raw).trim().slice(0, 60));
}
function goTo(step, silent) {
  const c = chat();
  if (c.step && c.step !== step) c.ctx.stack.push(c.step);
  c.step = step;
  if (!silent) STEPS[step].prompt();
}
function goBack() {
  const c = chat();
  const prev = c.ctx.stack.pop();
  if (!prev || prev === 'menu') { resetToMenu(); return; }
  c.step = prev;
  say('Volvamos un paso.');
  STEPS[prev].prompt();
}
function resetToMenu(silent) {
  const c = chat();
  c.step = 'menu'; c.ctx = { stack: [] }; c.misses = 0;
  if (!silent) STEPS.menu.prompt();
}
function startFlow(name, origin) {
  const c = chat();
  const lastText = origin ? '' : (c.ctx.lastText || '');
  const keepCard = c.ctx.emergencyCard;
  c.ctx = { emergencyCard: keepCard, lastText, stack: [], draftKey: uid(), startIdx: Math.max(0, c.log.length - 1) };
  c.misses = 0;
  if (origin) { sys('Iniciado desde el portal: ' + origin); c.ctx.startIdx = c.log.length; }
  c.step = 'menu';
  switch (name) {
    case 'factura': goTo('factura_contract'); break;
    case 'pago': c.ctx.contract = 'DEMO-101'; goTo('pago_confirm'); break;
    case 'fuga': {
      const t = lastText;
      c.ctx.dmg = /tubo|tuberia|rompio|roto|rota/.test(t) ? 'tubo' : /alcantarill|rebos/.test(t) ? 'alcantarillado' : 'fuga';
      c.ctx.dmgLabel = { tubo: 'tubo roto', alcantarillado: 'alcantarillado rebosado', fuga: 'fuga' }[c.ctx.dmg];
      goTo('fuga_sector'); break;
    }
    case 'sin_agua': goTo('sinagua_sector'); break;
    case 'reconexion': goTo('reconexion_contract'); break;
    case 'pqrsd': goTo('pqrsd_type'); break;
    case 'comercial': goTo('comercial_service'); break;
    case 'seguimiento': {
      const code = /\d{3,4}/.test(lastText) ? parseCode(lastText) : null;
      c.ctx.stack = [];
      if (code) { c.step = 'seguimiento_code'; showTracking(code); return; }
      goTo('seguimiento_code'); break;
    }
    case 'asesor': handoff(); break;
    default: resetToMenu();
  }
  c.ctx.stack = [];
}
function finishCase(data, msgTpl) {
  const c = chat();
  const r = createCase(Object.assign({}, data, {
    channel: 'AQUA', linkedChat: true, draftKey: c.ctx.draftKey, messages: transcriptFrom(c.ctx.startIdx || 0)
  }));
  c.activeCaseId = r.c.id;
  if (r.duplicate) { say('El caso ' + r.c.id + ' ya existe. No lo dupliqué.'); }
  else {
    say((msgTpl || 'Caso de prueba {id} creado. Puedes consultar su estado o hablar con un asesor.').replace('{id}', r.c.id));
    r.c.messages.push({ id: uid(), from: 'aqua', text: 'Caso de prueba ' + r.c.id + ' creado.', at: Date.now() });
    card('case', { id: r.c.id });
  }
  c.ctx = { stack: [], draftKey: null };
  c.step = 'case_after';
}
function doPay() {
  const c = chat();
  const k = c.ctx.contract || 'DEMO-101';
  const r = payInvoice(k);
  if (r.already) { say('Este pago ya se registró en la demo. No se cobra dos veces.'); if (r.receipt) card('receipt', { contract: k }); }
  else if (r.ok) { say('Pago simulado registrado. El saldo quedó en ' + money(0) + '.'); card('receipt', { contract: k }); toast('Pago simulado: saldo en $0'); }
  c.step = 'menu_after'; c.ctx = { stack: [] };
}
function showTracking(code) {
  const c = findCase(code);
  if (!c) {
    say('No encontré el código ' + code + '. Revisa los números y vuelve a escribirlo, o elige uno de los sugeridos.');
    chat().step = 'seguimiento_code';
    return;
  }
  card('tracking', { id: code });
  chat().step = c.linkedChat || c.id === chat().activeCaseId ? 'case_after' : 'menu_after';
}
function handoff() {
  const c = chat();
  let a = activeCase();
  if (a && a.status === 'resuelto') a = null;
  if (a) {
    if (a.handoff) {
      say('Tu caso ' + a.id + ' ya está en la bandeja de asesores. Estado: ' + STATUS[a.status] + '. No necesitas repetir tu historia.');
    } else {
      a.handoff = true; a.linkedChat = true;
      a.timeline.push({ at: Date.now(), text: 'Transferido a asesor desde AQUA con el contexto de la conversación', internal: false });
      say('Te transfiero con un asesor. Compartiré el caso ' + a.id + ' y esta conversación, así no tendrás que repetir tu historia.');
    }
  } else {
    const r = createCase({
      type: 'consulta', priority: 'normal', title: 'Solicitud de asesor desde AQUA', channel: 'AQUA', handoff: true, linkedChat: true,
      draftKey: 'handoff-' + (c.ctx.draftKey || uid()), messages: transcriptFrom(Math.max(0, c.log.length - 16))
    });
    a = r.c;
    a.timeline.push({ at: Date.now(), text: 'Transferido a asesor desde AQUA con el historial', internal: false });
    c.activeCaseId = a.id;
    say('Te transfiero con un asesor. Creé el caso ' + a.id + ' con esta conversación, así no tendrás que repetir tu historia.');
  }
  sys('En espera de un asesor · Caso ' + a.id);
  c.step = 'waiting'; c.misses = 0; c.ctx = { stack: [] };
}
function miss() {
  const c = chat();
  c.misses += 1;
  if (c.misses >= 2) {
    say('Parece que no logro entenderte. ¿Quieres hablar con un asesor? Conservo esta conversación para que no repitas nada.');
    c.ctx.offerHuman = true;
  } else {
    say('No entendí ese mensaje. Elige una de las opciones o escríbelo de otra forma.');
  }
}

/* Punto de entrada de cada mensaje del usuario (texto libre o botón). */
function handleInput(raw) {
  raw = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!raw) return;
  const c = chat();
  const entry = { id: uid(), from: 'user', text: raw, at: Date.now() };
  const an = analyze(raw);
  if (an && (an.intent || an.risk) && !RX.cancel.test(norm(raw)) && !RX.back.test(norm(raw))) entry.insight = { label: an.label, confidence: an.confidence, risk: an.risk, sector: an.sector };
  c.log.push(entry);
  const t = norm(raw);
  c.ctx.lastText = t;

  if (RX.cancel.test(t)) { say('Listo, cancelé este trámite. No se creó nada nuevo.'); resetToMenu(); return commit(); }
  if (RX.back.test(t) && !/menu/.test(t)) { goBack(); return commit(); }
  if (RX.menu.test(t) || t === 'menu') { resetToMenu(); return commit(); }
  if (RX.human.test(t)) { handoff(); return commit(); }

  // Aviso de seguridad primero, sin exigir formulario.
  let emergencyNow = false;
  if (RX.emergency.test(t) && !c.ctx.emergencyCard) {
    card('emergency', {});
    c.ctx.emergencyCard = true;
    emergencyNow = true;
  }

  const step = STEPS[c.step] || STEPS.menu;
  let ok = step.handle(t, raw);
  if (!ok) {
    const intent = detectIntent(t);
    if (intent) {
      startFlow(intent);
      ok = true;
    } else if (RX.greet.test(t)) { say('¡Hola! Soy AQUA, el asistente de demostración.'); STEPS.menu.prompt(); c.step = 'menu'; ok = true; }
    else if (RX.thanks.test(t)) { say('Con gusto. Aquí estaré si necesitas algo más.'); ok = true; }
    else if (emergencyNow) { say('Si quieres probar un reporte en la demo, elige «Reportar un daño».'); ok = true; }
  }
  if (ok) c.misses = 0; else miss();
  commit();
}

/* =====================================================================
   6. RENDER · AQUA
   ===================================================================== */
let renderedStep = null;
let seenIds = null;
function renderChat() {
  const log = $('#log');
  const atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  const prevLen = +log.dataset.len || 0;
  log.textContent = '';
  const first = seenIds === null;
  if (first) seenIds = new Set();
  for (const m of chat().log) {
    const node = renderMsg(m);
    const fresh = !first && !seenIds.has(m.id);
    if (fresh && node.classList) node.classList.add('in');
    log.appendChild(node);
    if (m.insight) {
      const ins = h('div', { class: 'insight' + (fresh ? ' msg in' : ''), 'aria-label': 'Lectura de AQUA' },
        m.insight.label ? h('span', null, icon('spark'), 'Detectado: ' + m.insight.label) : null,
        m.insight.confidence ? h('span', null, 'Confianza ' + m.insight.confidence) : null,
        m.insight.sector ? h('span', null, sectorName(m.insight.sector)) : null,
        m.insight.risk ? h('span', { class: 'risk' }, icon('alert'), 'Posible riesgo') : null);
      if (fresh) ins.classList.remove('msg');
      log.appendChild(ins);
    }
    seenIds.add(m.id);
  }
  log.dataset.len = chat().log.length;
  if (atBottom || chat().log.length !== prevLen) log.scrollTop = log.scrollHeight;

  const q = $('#quick');
  q.textContent = '';
  const c = chat();
  let opts = (STEPS[c.step] || STEPS.menu).quick();
  if (c.ctx.offerHuman && c.misses >= 2) opts = ['Hablar con un asesor', 'Menú'];
  renderedStep = c.step;
  const primary = /^(Confirmar|Confirmar pago simulado|Sí, crear reporte)$/;
  opts.forEach((label) => {
    q.appendChild(h('button', { type: 'button', class: 'qr' + (primary.test(label) ? ' primary' : ''), onclick: (e) => {
      if (renderedStep !== chat().step) return; // evita dobles clics sobre opciones ya vencidas
      if (e.detail > 1) return; // ignora el segundo clic de un doble clic
      e.currentTarget.disabled = true;
      handleInput(label);
    } }, label));
  });

  const a = activeCase();
  const pill = $('#case-pill');
  const st = $('#chat-status');
  if (a) {
    pill.hidden = false;
    pill.textContent = a.id + ' · ' + STATUS[a.status];
    st.textContent = a.handoff && !a.agent && a.status !== 'resuelto' ? 'En espera de un asesor' : a.agent ? 'Atiende: ' + agentName(a.agent) + ' (asesor demo)' : 'Asistente de demostración · respuestas por reglas';
  } else { pill.hidden = true; st.textContent = 'Asistente de demostración · respuestas por reglas'; }
  renderSideCase();
}
function renderMsg(m) {
  if (m.from === 'card') return renderCard(m.card);
  if (m.from === 'system') return h('div', { class: 'msg system' }, m.text);
  const cls = m.from === 'user' ? 'user' : m.from === 'agent' ? 'agent' : 'aqua';
  const who = m.from === 'agent' ? agentName(m.agent) + ' · Asesor demo' : m.from === 'aqua' ? 'AQUA' : null;
  return h('div', { class: 'msg ' + cls }, who ? h('span', { class: 'who' }, who) : null, m.text, h('time', null, fmtTime(m.at)));
}
function dl(rows) { return h('dl', null, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])); }
function renderCard(cd) {
  const d = cd.data || {};
  switch (cd.type) {
    case 'emergency':
      return h('div', { class: 'mcard emergency', role: 'alert' },
        h('h4', null, icon('alert', 'sm'), 'Si hay peligro inmediato'),
        h('p', { style: 'margin:0' }, 'Aléjate de la zona y busca ayuda por los canales oficiales de emergencia de tu municipio. Este simulador no avisa a la empresa ni a ninguna entidad.'));
    case 'invoice': {
      const k = d.contract, ci = CONTRACTS[k], b = S.billing[k];
      return h('div', { class: 'mcard' },
        h('h4', null, icon('bill', 'sm'), 'Factura ficticia · ' + k),
        dl([['Periodo', ci.period], ['Vencimiento', ci.due], ['Valor del periodo', money(ci.amount)], ['Saldo actual', money(b.balance)]]),
        h('div', { class: 'btns' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => printInvoice(k) }, icon('print', 'sm'), 'Imprimir'),
          b.balance > 0 ? h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { handleInput('Simular pago'); } }, icon('card', 'sm'), 'Simular pago') : null));
    }
    case 'paysummary': {
      const k = d.contract, b = S.billing[k];
      return h('div', { class: 'mcard' },
        h('h4', null, icon('card', 'sm'), 'Resumen del pago simulado'),
        dl([['Contrato', k], ['Periodo', CONTRACTS[k].period], ['Total', money(b.balance || (b.receipt ? b.receipt.amount : 0))], ['Medio', 'Simulación, sin datos bancarios']]));
    }
    case 'receipt': {
      const b = S.billing[d.contract], r = b.receipt;
      if (!r) return h('div', { class: 'msg system' }, 'Sin comprobante');
      return h('div', { class: 'mcard ok' },
        h('h4', null, icon('check', 'sm'), 'Comprobante ficticio'),
        dl([['Código', r.code], ['Contrato', r.contract], ['Valor', money(r.amount)], ['Fecha', fmtDT(r.at)], ['Saldo', money(b.balance)]]),
        h('p', { class: 'small muted', style: 'margin:0' }, 'Sin validez: demostración sin movimiento de dinero.'));
    }
    case 'case': {
      const c = findCase(d.id); if (!c) return h('div');
      return h('div', { class: 'mcard' },
        h('h4', null, icon('doc', 'sm'), 'Caso de prueba ' + c.id),
        dl([['Tipo', TYPES[c.type]], ['Prioridad', c.priority === 'alta' ? 'Prioritario' : 'Normal'], ['Estado', STATUS[c.status]]]));
    }
    case 'notice': {
      const n = noticeData(Date.now()).find((x) => x.sector === d.sector && x.state !== 'finalizado');
      if (!n) return h('div');
      return h('div', { class: 'mcard' }, h('h4', null, icon('alert', 'sm'), n.title),
        dl([['Estado', NOTICE_STATE[n.state]], ['Fecha', cap(fmtDay(n.when))], ['Horario', n.window]]),
        h('p', { class: 'small muted', style: 'margin:0' }, n.details));
    }
    case 'tracking': {
      const c = findCase(d.id); if (!c) return h('div');
      const publicTl = c.timeline.filter((x) => !x.internal).slice(-6);
      const replies = c.messages.filter((m) => m.from === 'agent');
      return h('div', { class: 'mcard' },
        h('h4', null, icon('search', 'sm'), 'Seguimiento ' + c.id),
        dl([['Asunto', c.title], ['Estado', STATUS[c.status]], ['Creado', fmtDT(c.createdAt)]]),
        replies.length ? h('p', { class: 'small', style: 'margin:0 0 6px' }, h('b', null, 'Última respuesta: '), replies[replies.length - 1].text) : null,
        c.resolution && c.status === 'resuelto' ? h('p', { class: 'small', style: 'margin:0 0 6px' }, h('b', null, 'Solución: '), c.resolution) : null,
        h('ul', { class: 'tl' }, publicTl.map((x) => h('li', null, h('span', null, x.text, h('small', null, fmtDT(x.at)))))));
    }
  }
  return h('div');
}
function renderSideCase() {
  const box = $('#side-case');
  box.textContent = '';
  const a = activeCase();
  box.appendChild(h('p', { class: 'eyebrow' }, 'Caso activo en esta conversación'));
  if (!a) {
    box.appendChild(h('h3', null, 'Todavía no hay caso'));
    box.appendChild(h('p', { class: 'small muted', style: 'margin:0' }, 'Escribe «Hay una fuga frente a mi casa» para ver el recorrido principal.'));
    return;
  }
  box.appendChild(h('h3', null, a.id));
  box.appendChild(h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px' },
    h('span', { class: 'chip st-' + a.status }, STATUS[a.status]),
    h('span', { class: 'chip pr-' + a.priority }, a.priority === 'alta' ? 'Prioritario' : 'Normal'),
    a.handoff ? h('span', { class: 'chip st-asignado' }, 'Transferido') : null));
  box.appendChild(h('p', { class: 'small', style: 'margin:0 0 6px' }, a.title));
  box.appendChild(h('p', { class: 'small muted', style: 'margin:0 0 12px' }, 'Responsable: ' + agentName(a.agent)));
  box.appendChild(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { S.panel.selected = a.id; go('panel'); } }, icon('panel', 'sm'), 'Ver en el panel'));
}

/* =====================================================================
   7. RENDER · PORTAL
   ===================================================================== */
function renderNotices() {
  const sel = $('#notice-filter');
  const f = sel.value;
  const list = $('#notice-list');
  list.textContent = '';
  const all = noticeData(Date.now());
  const sectors = f ? [f] : SECTORS.map((s) => s.id);
  let shown = 0;
  sectors.forEach((sid) => {
    all.filter((n) => n.sector === sid).forEach((n) => {
      shown++;
      const dId = 'nd-' + sid + '-' + n.state;
      const det = h('p', { class: 'details', id: dId, hidden: true }, n.details);
      const btn = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'aria-expanded': 'false', 'aria-controls': dId, onclick: (e) => {
        const open = det.hidden; det.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open));
        e.currentTarget.lastChild.textContent = open ? 'Ocultar detalles' : 'Ver detalles';
      } }, icon('arrow', 'sm'), h('span', null, 'Ver detalles'));
      list.appendChild(h('article', { class: 'card notice-card glow ' + n.state },
        h('span', { class: 'dot' }, icon(n.state === 'finalizado' ? 'check' : n.state === 'programado' ? 'clock' : 'wrench')),
        h('div', { style: 'min-width:0' },
          h('span', { class: 'chip state-' + n.state }, NOTICE_STATE[n.state]),
          h('h3', null, n.title),
          h('div', { class: 'meta' }, h('span', null, sectorName(n.sector)), h('span', null, cap(fmtDay(n.when))), h('span', null, n.window))),
        btn, det));
    });
  });
  const quiet = sectors.filter((sid) => !all.some((n) => n.sector === sid && n.state !== 'finalizado'));
  if (f && quiet.length) {
    list.appendChild(h('article', { class: 'card notice-card ok' }, h('span', { class: 'dot' }, icon('check')),
      h('div', null, h('h3', null, 'Sin novedades en ' + sectorName(f)), h('p', { class: 'small muted', style: 'margin:0' }, 'No hay avisos activos para este sector en la demo. Si no tienes servicio, puedes reportarlo con AQUA.'))));
  } else if (!f) {
    list.appendChild(h('p', { class: 'small muted', style: 'margin:0' }, 'Sin novedades activas: ' + quiet.map(sectorName).join(', ') + '.'));
  }
  if (!shown && !f) list.appendChild(h('p', null, 'No hay avisos.'));
}

/* =====================================================================
   8. RENDER · PANEL
   ===================================================================== */
const filters = { q: '', sector: '', type: '', status: '', agent: '' };
let prevM = null;
function countUp(el, from, to) {
  if (!FX || from === to) return;
  el.classList.add('bump');
  const t0 = performance.now(), d = 500;
  const step = (t) => { const p = Math.min(1, (t - t0) / d); el.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
  el.textContent = String(from); requestAnimationFrame(step);
}
function renderMetrics() {
  const m = computeMetrics(S.cases);
  const box = $('#metrics');
  box.textContent = '';
  const tile = (k, v, s, cls, key) => {
    const vEl = h('div', { class: 'v' }, v);
    if (key && prevM && typeof m[key] === 'number' && prevM[key] !== m[key]) countUp(vEl, prevM[key], m[key]);
    return h('div', { class: 'card metric glow ' + (cls || '') }, h('div', { class: 'k' }, k), vEl, h('div', { class: 's' }, s));
  };
  const _m = m; setTimeout(() => { prevM = _m; }, 0);
  box.append(
    tile('Abiertos', String(m.open), 'Simulado · sin resolver', '', 'open'),
    tile('Prioritarios pendientes', String(m.priorityPending), 'Simulado · posible riesgo', m.priorityPending ? 'hot' : '', 'priorityPending'),
    tile('Resueltos', String(m.resolved), 'Simulado · con resumen', '', 'resolved'),
    tile('Mediana 1.ª respuesta humana', m.median == null ? 'Sin datos' : fmtDur(m.median), 'Simulado · n = ' + m.n + ' casos con respuesta'));
}
function filtered() {
  const q = norm(filters.q).replace(/\s/g, '');
  return sortCases(S.cases.filter((c) =>
    (!q || norm(c.id).replace(/[\s-]/g, '').includes(q.replace(/-/g, ''))) &&
    (!filters.sector || c.sector === filters.sector) &&
    (!filters.type || c.type === filters.type) &&
    (!filters.status || c.status === filters.status) &&
    (!filters.agent || (filters.agent === 'none' ? !c.agent : c.agent === filters.agent))));
}
function renderList() {
  const ul = $('#case-list');
  ul.textContent = '';
  const list = filtered();
  $('#list-count').textContent = list.length + ' de ' + S.cases.length + ' casos · prioridad y antigüedad';
  if (!list.length) ul.appendChild(h('li', { class: 'card empty' }, 'No hay casos con esos filtros.'));
  list.forEach((c) => {
    ul.appendChild(h('li', null, h('button', { class: 'case-item', type: 'button', 'aria-current': S.panel.selected === c.id ? 'true' : 'false', onclick: () => selectCase(c.id) },
      h('span', { class: 'row' },
        c.priority === 'alta' && c.status !== 'resuelto' ? h('span', { class: 'prio-flag', title: 'Prioritario' }) : null,
        h('span', { class: 'code' }, c.id),
        h('span', { class: 'chip st-' + c.status }, STATUS[c.status]),
        h('span', { class: 'age' }, rel(c.createdAt))),
      h('span', { class: 'title' }, c.title),
      h('span', { class: 'meta' }, TYPES[c.type] + ' · ' + (c.sector ? sectorName(c.sector) : 'Sin sector') + ' · ' + agentName(c.agent) + (c.handoff && !c.agent ? ' · En espera' : '')))));
  });
}
function selectCase(id) {
  S.panel.selected = id;
  $('#resolve-text').value = ''; $('#d-resolve').hidden = true; $('#reply-err').hidden = true;
  commit();
  if (window.matchMedia('(max-width:960px)').matches) window.scrollTo({ top: $('#inbox').offsetTop - 70 });
}
function renderDetail() {
  const c = S.panel.selected && findCase(S.panel.selected);
  $('#inbox').classList.toggle('has-detail', !!c);
  $('#detail-empty').hidden = !!c;
  $('#detail-body').hidden = !c;
  if (!c) return;
  const me = S.panel.actingAs;
  const head = $('#d-head'); head.textContent = '';
  head.appendChild(h('div', { style: 'min-width:0' },
    h('p', { class: 'eyebrow', style: 'margin:0' }, c.id),
    h('h2', null, c.title),
    h('div', { class: 'chips' },
      h('span', { class: 'chip st-' + c.status }, STATUS[c.status]),
      h('span', { class: 'chip pr-' + c.priority }, c.priority === 'alta' ? 'Prioritario' : 'Prioridad normal'),
      c.handoff ? h('span', { class: 'chip st-asignado' }, 'Transferido desde AQUA') : null)));

  const meta = $('#d-meta'); meta.textContent = '';
  [['Tipo', TYPES[c.type]], ['Sector', c.sector ? sectorName(c.sector) : '—'], ['Referencia', c.reference || '—'], ['Responsable', agentName(c.agent)], ['Creado', fmtDT(c.createdAt) + ' (' + rel(c.createdAt) + ')'], ['Canal', c.channel]]
    .forEach(([k, v]) => meta.appendChild(h('div', null, h('dt', null, k), h('dd', null, v))));

  renderCopilot(c);
  const bar = $('#d-actions'); bar.textContent = '';
  if (c.status !== 'resuelto') {
    if (c.agent !== me) bar.appendChild(h('button', { class: 'btn btn-primary btn-sm', type: 'button', id: 'act-take', onclick: () => { takeCase(c.id, me); toast('Caso tomado por ' + agentName(me)); commit(); } }, icon('user', 'sm'), c.agent ? 'Tomar caso' : 'Tomar caso'));
    const sel = h('select', { class: 'input', id: 'reassign', 'aria-label': 'Reasignar a' }, h('option', { value: '' }, 'Reasignar a…'), AGENTS.filter((a) => a.id !== c.agent).map((a) => h('option', { value: a.id }, a.name)));
    sel.addEventListener('change', () => { if (sel.value) { takeCase(c.id, sel.value); toast('Reasignado a ' + agentName(sel.value)); commit(); } });
    bar.appendChild(sel);
    bar.appendChild(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'act-resolve', onclick: () => { $('#d-resolve').hidden = false; $('#resolve-text').focus(); } }, icon('check', 'sm'), 'Resolver'));
  } else {
    bar.appendChild(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'act-reopen', onclick: () => { reopenCase(c.id, me); toast('Caso reabierto'); commit(); } }, icon('reset', 'sm'), 'Reabrir'));
    bar.appendChild(h('span', { class: 'small muted' }, 'Solución: ' + c.resolution));
  }

  const convo = $('#d-convo'); convo.textContent = '';
  const items = c.messages.map((m) => Object.assign({ kind: 'msg' }, m)).concat(c.notes.map((n) => Object.assign({ kind: 'note' }, n))).sort((a, b) => a.at - b.at);
  items.forEach((m) => {
    if (m.kind === 'note') convo.appendChild(h('div', { class: 'msg note' }, h('span', { class: 'who' }, 'Nota interna · ' + agentName(m.agent) + ' · no visible para el usuario'), m.text, h('time', null, fmtDT(m.at))));
    else {
      const cls = m.from === 'user' ? 'user' : m.from === 'agent' ? 'agent' : 'aqua';
      const who = m.from === 'agent' ? agentName(m.agent) : m.from === 'aqua' ? 'AQUA (automática)' : 'Usuario';
      convo.appendChild(h('div', { class: 'msg ' + cls }, h('span', { class: 'who' }, who), m.text, h('time', null, fmtDT(m.at))));
    }
  });
  convo.scrollTop = convo.scrollHeight;

  const tl = $('#d-timeline'); tl.textContent = '';
  c.timeline.slice().sort((a, b) => b.at - a.at).forEach((x) => tl.appendChild(h('li', { class: x.internal ? 'internal' : '' }, x.text, h('small', null, fmtDT(x.at) + (x.internal ? ' · interno' : ' · visible para el usuario')))));
}
function copilotFor(c) {
  const now = Date.now();
  const userMsgs = c.messages.filter((m) => m.from === 'user');
  const text = norm(userMsgs.map((m) => m.text).join(' ') + ' ' + c.title);
  const risk = RX.emergency.test(text);
  const water = ['fuga', 'sin_agua'];
  const similar = S.cases.filter((x) => x.id !== c.id && c.sector && x.sector === c.sector && x.status !== 'resuelto' &&
    (x.type === c.type || (water.includes(x.type) && water.includes(c.type))));
  const notice = c.sector ? noticeData(now).find((n) => n.sector === c.sector && n.state !== 'finalizado') : null;
  const prio = c.type === 'fuga' || risk ? 'alta' : 'normal';
  const where = (c.sector ? ' en ' + sectorName(c.sector) : '') + (c.reference ? ', ' + lower1(c.reference) : '');
  const subject = c.sector && c.title.includes(sectorName(c.sector)) ? c.title + (c.reference ? ', ' + lower1(c.reference) : '') : c.title + where;
  let summary = subject + '. El usuario escribió ' + userMsgs.length + (userMsgs.length === 1 ? ' mensaje' : ' mensajes') +
    (c.handoff ? ' y pidió hablar con un asesor' : '') + '. ';
  if (c.status === 'resuelto') summary += 'Caso resuelto: ' + c.resolution;
  else summary += c.firstHumanAt ? 'Ya tiene respuesta humana.' : 'Aún sin respuesta humana; lleva ' + (now - c.createdAt < MIN ? 'menos de un minuto' : fmtDur(now - c.createdAt)) + ' en espera.';
  const ref = c.reference ? lower1(c.reference) : 'el punto indicado';
  const replies = {
    fuga: 'Recibimos tu reporte: ' + lower1(c.title) + ', ' + ref + '. Un equipo de ejemplo revisará el punto y te contaremos aquí cualquier novedad.',
    sin_agua: notice ? 'En ' + sectorName(c.sector) + ' hay un aviso activo: ' + lower1(notice.title) + '. Si el servicio no se normaliza después de ese horario, te ayudamos por aquí.'
      : 'Estamos revisando el servicio en ' + (c.sector ? sectorName(c.sector) : 'tu sector') + '. Te avisaremos por este medio cuando tengamos novedades.',
    reconexion: 'Recibimos tu solicitud de reconexión. Un asesor revisará el estado del contrato y te contará aquí los pasos a seguir.',
    pqrsd: 'Recibimos tu ' + lower1(c.title) + '. Te responderemos por este medio con el resultado de la revisión.',
    comercial: 'Gracias por tu interés. Te compartiremos los requisitos de ejemplo para la consulta de disponibilidad del proyecto.',
    factura: 'Con gusto te ayudo. ¿Quieres que revisemos el detalle de tu última factura de ejemplo?',
    consulta: 'Hola, ya revisé tu conversación con AQUA. ¿En qué más te puedo ayudar?'
  };
  return { summary, prio, risk, similar, notice, reply: c.status === 'resuelto' ? null : replies[c.type] };
}
function renderCopilot(c) {
  const box = $('#d-ai');
  box.textContent = '';
  const k = copilotFor(c);
  box.append(h('div', { class: 'copilot-head' }, icon('spark'), h('b', null, 'Copiloto del asesor'),
    h('span', { class: 'tagline' }, 'Simulado con reglas locales · revisa antes de enviar')));
  box.append(h('p', null, k.summary));
  box.append(h('div', { class: 'facts' },
    h('span', { class: 'fact' + (k.prio === 'alta' ? ' warn' : '') }, 'Prioridad sugerida: ' + (k.prio === 'alta' ? 'alta' : 'normal') + (k.risk ? ' (menciona riesgo)' : c.type === 'fuga' ? ' (daño en red)' : '')),
    k.similar.length ? h('span', { class: 'fact warn' }, k.similar.length + (k.similar.length === 1 ? ' caso parecido abierto' : ' casos parecidos abiertos') + ' en el sector') : h('span', { class: 'fact' }, 'Sin casos parecidos en el sector'),
    k.notice ? h('span', { class: 'fact' }, 'Aviso activo: ' + NOTICE_STATE[k.notice.state]) : null));
  if (k.reply) {
    box.append(h('div', { class: 'sugg' }, h('small', null, 'Respuesta sugerida'), k.reply));
    box.append(h('div', null, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'use-sugg', onclick: () => {
      const pub = document.querySelector('input[name="mode"][value="public"]');
      pub.checked = true; pub.dispatchEvent(new Event('change', { bubbles: true }));
      $('#reply-text').value = k.reply; $('#reply-text').focus();
    } }, icon('spark', 'sm'), 'Usar respuesta sugerida')));
  }
}
function populateSelects() {
  const opt = (v, t) => h('option', { value: v }, t);
  const fill = (sel, first, items) => { sel.textContent = ''; sel.appendChild(opt('', first)); items.forEach(([v, t]) => sel.appendChild(opt(v, t))); };
  fill($('#notice-filter'), 'Todos los sectores', SECTORS.map((s) => [s.id, s.name]));
  fill($('#cf-sector'), 'Elige un sector', SECTORS.map((s) => [s.id, s.name]));
  fill($('#f-sector'), 'Todos', SECTORS.map((s) => [s.id, s.name]));
  fill($('#f-type'), 'Todos', Object.entries(TYPES));
  fill($('#f-status'), 'Todos', Object.entries(STATUS));
  fill($('#f-agent'), 'Todos', [['none', 'Sin asignar']].concat(AGENTS.map((a) => [a.id, a.name])));
  const acting = $('#acting'); acting.textContent = '';
  AGENTS.forEach((a) => acting.appendChild(opt(a.id, a.name + ' (demo)')));
}

/*__GALLERY__*/

/* =====================================================================
   9. PROPUESTA, IMPRESIÓN, NAVEGACIÓN
   ===================================================================== */
function renderSig() {
  const s = S.sig;
  document.querySelectorAll('[data-sig="name"]').forEach((el) => { el.textContent = s.name || 'José Lugo'; });
  document.querySelectorAll('[data-sig="role"]').forEach((el) => { el.textContent = s.role; el.hidden = !s.role; });
  const ct = $('#sig-contact'); ct.textContent = '';
  const parts = [];
  if (s.phone.trim()) parts.push('Teléfono: ' + s.phone.trim());
  if (s.email.trim()) parts.push('Correo: ' + s.email.trim());
  ct.textContent = parts.join(' · ');
  ct.hidden = !parts.length;
  $('#prop-date').textContent = fmtDate(Date.now());
}
function printInvoice(k) {
  const ci = CONTRACTS[k], b = S.billing[k];
  const box = $('#print-invoice'); box.textContent = '';
  box.appendChild(h('div', { class: 'inv' },
    h('div', { class: 'wm' }, 'DEMO'),
    h('h2', { style: 'color:#073653' }, 'Acuantioquia Smart · Factura de demostración'),
    h('p', null, 'Documento ficticio sin validez. Propuesta independiente de José Lugo · Demo con datos ficticios.'),
    h('table', null, [['Contrato', k], ['Titular', ci.holder], ['Dirección', ci.address], ['Periodo', ci.period], ['Vencimiento', ci.due], ['Valor del periodo', money(ci.amount)], ['Saldo actual', money(b.balance)], ['Estado', b.balance ? 'Pendiente (simulado)' : 'Al día (simulado)']]
      .map(([a, v]) => h('tr', null, h('td', null, a), h('td', { style: 'text-align:right;font-weight:700' }, v)))),
    h('p', { style: 'font-size:9pt;color:#555' }, 'Generada el ' + fmtDT(Date.now()) + ' · DEMO')));
  doPrint('invoice');
}
function doPrint(kind) {
  document.body.dataset.print = kind;
  try { window.print(); } catch (e) { toast('La impresión no está disponible en este entorno.'); }
  setTimeout(() => { if (document.body.dataset.print === kind && !window.__printing) delete document.body.dataset.print; }, 1500);
}
let VIEW = 'portal';
function go(view, opts) {
  if (!['portal', 'aqua', 'panel', 'galeria', 'propuesta'].includes(view)) view = 'portal';
  VIEW = view;
  document.body.dataset.view = view;
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + view));
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-current', t.dataset.go === view ? 'page' : 'false'));
  if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
  if (view === 'aqua') { S.chat.lastSeen = Date.now(); }
  if (view === 'panel') { S.panel.seenCount = S.cases.length; }
  if (view !== 'portal') stopAllCarousels();
  if (!(opts && opts.keepScroll)) window.scrollTo(0, 0);
  commit();
  if (view === 'galeria') renderGallery();
  if (view === 'portal') refreshGallery(true);
  if (view === 'aqua' && window.matchMedia('(min-width:901px)').matches && !tourOn) setTimeout(() => $('#chat-input').focus(), 30);
  tourSide();
}
function openAqua(flow, origin) {
  if (!chat().log.length) greet();
  go('aqua');
  startFlow(flow, origin);
  commit();
}
function greet() {
  say('Hola, soy AQUA, el asistente de demostración de Acuantioquia Smart. ¿Qué necesitas hacer hoy?');
  chat().step = 'menu';
}
function renderBadges() {
  const unread = chat().log.filter((m) => (m.from === 'agent' || m.from === 'system') && m.at > chat().lastSeen).length;
  const b = $('#aqua-badge'); b.hidden = VIEW === 'aqua' || !unread; b.textContent = unread;
  const fresh = S.cases.length - (S.panel.seenCount || 0);
  const p = $('#panel-badge'); p.hidden = VIEW === 'panel' || fresh <= 0; p.textContent = fresh;
}
function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3200);
}
function confirmDialog(title, text) {
  return new Promise((resolve) => {
    const d = $('#confirm-dlg');
    $('#dlg-title').textContent = title; $('#dlg-text').textContent = text;
    const onClose = () => { d.removeEventListener('close', onClose); resolve(d.returnValue === 'ok'); };
    d.addEventListener('close', onClose);
    d.returnValue = '';
    if (typeof d.showModal === 'function') d.showModal(); else resolve(true);
  });
}

function render() {
  renderChat();
  renderMetrics();
  renderList();
  renderDetail();
  renderBadges();
  renderSig();
  $('#acting').value = S.panel.actingAs;
  refreshGallery();
}
function commit() { save(); render(); }

/* =====================================================================
   10. EVENTOS
   ===================================================================== */
function bind() {
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const s = e.target.closest('[data-start]');
    if (s) {
      e.preventDefault();
      const label = { factura: 'Consultar factura', pago: 'Simular pago', fuga: 'Reportar un daño', seguimiento: 'Consultar solicitud', sin_agua: 'No tengo agua', pqrsd: 'PQRSD', comercial: 'Proyecto urbanístico', asesor: 'Pedir asesor' }[s.dataset.start];
      openAqua(s.dataset.start, label);
      return;
    }
    const sc = e.target.closest('[data-scroll]');
    if (sc) { e.preventDefault(); const t = document.getElementById(sc.dataset.scroll); if (t) t.scrollIntoView({ block: 'start' }); }
  });
  window.addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v && v !== VIEW) go(v); });
  window.addEventListener('beforeprint', () => { window.__printing = true; if (!document.body.dataset.print && VIEW === 'propuesta') document.body.dataset.print = 'proposal'; });
  window.addEventListener('afterprint', () => { window.__printing = false; delete document.body.dataset.print; });

  $('#composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#chat-input');
    const v = inp.value;
    inp.value = '';
    handleInput(v);
    inp.focus();
  });
  $('#t-back').addEventListener('click', () => handleInput('Volver'));
  $('#t-cancel').addEventListener('click', () => handleInput('Cancelar'));
  $('#t-human').addEventListener('click', () => handleInput('Hablar con un asesor'));
  const tl = $('#try-list');
  TRY_PHRASES.forEach((p) => tl.appendChild(h('button', { type: 'button', onclick: () => handleInput(p) }, p)));

  $('#notice-filter').addEventListener('change', renderNotices);
  const tabs = [['#tab-res', '#pane-res'], ['#tab-pro', '#pane-pro']];
  tabs.forEach(([t, p], i) => $(t).addEventListener('click', () => {
    tabs.forEach(([t2, p2], j) => { $(t2).setAttribute('aria-selected', String(i === j)); $(p2).hidden = i !== j; });
  }));
  $('.seg').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = $('#tab-res').getAttribute('aria-selected') === 'true' ? '#tab-pro' : '#tab-res';
    $(next).click(); $(next).focus();
  });

  $('#contact-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const motivo = $('#cf-motivo').value, sector = $('#cf-sector').value, msg = $('#cf-msg').value;
    const err = $('#cf-err');
    if (!motivo || !sector || !msg) { err.hidden = false; err.textContent = 'Completa los tres campos con opciones de ejemplo.'; return; }
    err.hidden = true;
    const titles = { consulta: 'Consulta sobre factura (formulario)', pqrsd: 'Sugerencia sobre el servicio', comercial: 'Información para proyecto urbanístico' };
    const r = createCase({ type: motivo, priority: 'normal', title: titles[motivo], sector, channel: 'Formulario', messages: [{ from: 'user', text: msg }] });
    const out = $('#cf-result'); out.textContent = '';
    out.appendChild(h('div', { class: 'result' }, h('b', null, 'Solicitud de prueba ' + r.c.id + ' creada. '), 'Sin validez oficial. ',
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', style: 'margin-top:8px', onclick: () => {
        r.c.linkedChat = true; chat().activeCaseId = r.c.id;
        if (!chat().log.length) greet();
        go('aqua'); handleInput(r.c.id);
      } }, icon('search', 'sm'), 'Seguir en AQUA')));
    e.target.reset();
    commit();
  });

  ['q', 'sector', 'type', 'status', 'agent'].forEach((k) => {
    const el = $('#f-' + k);
    el.addEventListener(k === 'q' ? 'input' : 'change', () => { filters[k] = el.value; renderList(); });
  });
  $('#acting').addEventListener('change', (e) => { S.panel.actingAs = e.target.value; commit(); });
  $('#back-list').addEventListener('click', () => { S.panel.selected = null; commit(); });
  $('#reset-demo').addEventListener('click', async () => {
    const ok = await confirmDialog('¿Restablecer la demo?', 'Se borrarán los casos creados, los pagos simulados, la conversación y las fotos de prueba de la galería. Volverán los ocho casos y las nueve ilustraciones iniciales.');
    if (!ok) return;
    await wipeFiles();
    S = initialState(S.sig);
    gErrors = []; gTab = 'activas'; $('#g-upload-msg').textContent = '';
    Object.keys(filters).forEach((k) => { filters[k] = ''; const el = $('#f-' + k); if (el) el.value = ''; });
    greet();
    commit();
    refreshGallery(true);
    toast('Demo restablecida');
  });
  document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener('change', () => {
    const note = document.querySelector('input[name="mode"]:checked').value === 'note';
    $('#reply-text').placeholder = note ? 'Escribe una nota que solo verá el equipo' : 'Escribe la respuesta que verá el usuario';
    $('#mode-help').textContent = note ? 'La nota interna queda fuera de la vista del usuario.' : 'El usuario verá esta respuesta en AQUA.';
    $('#reply-send').lastChild.textContent = note ? 'Guardar nota interna' : 'Enviar respuesta';
  }));
  const tpl = $('#reply-templates');
  REPLY_TEMPLATES.forEach((t) => tpl.appendChild(h('button', { type: 'button', onclick: () => { $('#reply-text').value = t; $('#reply-text').focus(); } }, t)));
  $('#reply-send').addEventListener('click', () => {
    const id = S.panel.selected; if (!id) return;
    const txt = $('#reply-text').value.trim();
    const err = $('#reply-err');
    if (!txt) { err.hidden = false; err.textContent = 'Escribe un mensaje antes de enviar.'; return; }
    err.hidden = true;
    const note = document.querySelector('input[name="mode"]:checked').value === 'note';
    const ok = note ? noteCase(id, S.panel.actingAs, txt) : replyCase(id, S.panel.actingAs, txt);
    if (ok) { $('#reply-text').value = ''; toast(note ? 'Nota interna guardada' : 'Respuesta enviada al usuario (simulado)'); commit(); }
  });
  $('#resolve-ok').addEventListener('click', () => {
    const txt = $('#resolve-text').value.trim();
    const err = $('#resolve-err');
    if (txt.length < 5) { err.hidden = false; err.textContent = 'El resumen de la solución es obligatorio (mínimo 5 caracteres).'; $('#resolve-text').focus(); return; }
    err.hidden = true;
    if (resolveCase(S.panel.selected, S.panel.actingAs, txt)) { $('#resolve-text').value = ''; $('#d-resolve').hidden = true; toast('Caso resuelto'); commit(); }
  });
  $('#resolve-cancel').addEventListener('click', () => { $('#d-resolve').hidden = true; $('#resolve-err').hidden = true; });

  [['name', '#sig-name'], ['role', '#sig-role'], ['phone', '#sig-phone'], ['email', '#sig-email']].forEach(([k, sel]) => {
    const el = $(sel); el.value = S.sig[k] || '';
    el.addEventListener('input', () => { S.sig[k] = el.value.slice(0, 90); save(); renderSig(); });
  });
  $('#print-prop').addEventListener('click', () => doPrint('proposal'));
}

/* =====================================================================
   11. ARRANQUE
   ===================================================================== */
/* Efectos: solo si la persona no pidió reducir el movimiento. Nada bloquea clics ni retrasa acciones. */
const FX = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const safe = (fn, name) => { try { fn(); } catch (e) { if (window.console) console.warn('efecto ' + name + ' omitido', e); } };
function initAsk() {
  const form = $('#ask'), inp = $('#ask-input'), read = $('#ask-read'), tryBox = $('#ask-try');
  const paint = () => {
    read.textContent = '';
    const a = analyze(inp.value);
    if (!a) { read.appendChild(h('span', null, 'AQUA entiende frases como «se rompió un tubo» o «¿cuánto debo?».')); return; }
    if (a.label) read.appendChild(h('span', { class: 'ai-chip ok' }, icon('spark'), a.label));
    else read.appendChild(h('span', { class: 'ai-chip' }, 'Sigue escribiendo…'));
    if (a.confidence) read.appendChild(h('span', { class: 'ai-chip' }, 'Confianza ' + a.confidence));
    if (a.sector) read.appendChild(h('span', { class: 'ai-chip' }, icon('pin'), sectorName(a.sector)));
    if (a.risk) read.appendChild(h('span', { class: 'ai-chip risk' }, icon('alert'), 'Posible riesgo: verás primero el aviso de seguridad'));
  };
  inp.addEventListener('input', paint);
  paint();
  ['Hay una fuga frente a mi casa', '¿Cuánto debo?', 'No tengo agua en Mirador'].forEach((p) =>
    tryBox.appendChild(h('button', { type: 'button', onclick: () => { inp.value = p; paint(); inp.focus(); } }, p)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = inp.value.trim();
    if (!v) { inp.focus(); return; }
    inp.value = ''; paint();
    if (!chat().log.length) greet();
    go('aqua');
    handleInput(v);
  });
}
function initFx() {
  if (!FX) return;
  document.documentElement.classList.add('fx');
  // Secuencia de entrada del titular, palabra por palabra (el texto completo sigue en el HTML).
  const h1 = document.querySelector('.hero h1');
  if (h1 && !h1.querySelector('.w')) {
    const words = h1.textContent.split(' ');
    h1.textContent = '';
    h1.setAttribute('aria-label', words.join(' '));
    words.forEach((w, i) => { h1.appendChild(h('span', { class: 'w', style: '--i:' + i, 'aria-hidden': 'true' }, w)); if (i < words.length - 1) h1.appendChild(document.createTextNode(' ')); });
  }
  document.querySelectorAll('.hero .action').forEach((a, i) => a.style.setProperty('--i', i));
  // Aparición al desplazar con umbral bajo y red de seguridad.
  const rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.05 });
    rv.forEach((el) => io.observe(el));
  }
  setTimeout(() => rv.forEach((el) => el.classList.add('in')), 4000);
  // Montañas en capas y luz que siguen al puntero; desplazamiento y barra de progreso.
  const hero = document.querySelector('.hero');
  let raf = 0;
  hero.addEventListener('pointermove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      hero.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });
  const bar = $('#progress');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(3) : 0);
    hero.style.setProperty('--sy', Math.min(1, scrollY / 600).toFixed(3));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // Brillo que sigue al puntero en tarjetas.
  document.addEventListener('pointermove', (e) => {
    const g = e.target.closest && e.target.closest('.glow');
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty('--px', (e.clientX - r.left) + 'px'); g.style.setProperty('--py', (e.clientY - r.top) + 'px');
  }, { passive: true });
  document.querySelectorAll('.action,.service,.channel,.notice-card').forEach((el) => el.classList.add('glow'));
  // Onda al pulsar: responde a la acción sin retrasarla.
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('.btn,.qr,.tab,.ask-go,.fab,.chat-tools button,.send,.action');
    if (!b) return;
    const r = b.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2;
    const sp = h('span', { class: 'ripple', style: 'width:' + size + 'px;height:' + size + 'px;left:' + (e.clientX - r.left - size / 2) + 'px;top:' + (e.clientY - r.top - size / 2) + 'px' });
    b.appendChild(sp); setTimeout(() => sp.remove(), 600);
  }, { passive: true });
}
/* El botón flotante solo aparece cuando los cuatro accesos ya no están a la vista, para no tapar botones. */
function watchFab() {
  const fab = document.querySelector('.fab'), acts = document.querySelector('.actions');
  if (!fab || !acts || !('IntersectionObserver' in window)) return;
  new IntersectionObserver((en) => { fab.classList.toggle('away', en[0].isIntersecting); }, { threshold: 0 }).observe(acts);
}
/*__TOUR__*/

S = load();
watchFab();
safe(initAsk, 'barra IA');
safe(initFx, 'efectos');
populateSelects();
bind();
safe(initTour, 'recorrido');
renderNotices();
if (!S.chat.log.length) greet();
const startView = location.hash.slice(1);
safe(initCarousels, 'carrusel');
safe(bindGallery, 'galería');
go(['portal', 'aqua', 'panel', 'galeria', 'propuesta'].includes(startView) ? startView : 'portal');
loadFiles();
/* PWA: solo en http(s); al abrir el archivo con doble clic (file://) no hace falta. */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('service-worker.js').catch(() => {});
}
if (!storageOK) toast('Almacenamiento bloqueado: la demo funciona en memoria durante esta sesión.');

/* API de prueba (solo lectura y acciones de demo) para la verificación automatizada. */
window.__AQ = {
  state: () => S, metrics: () => computeMetrics(S.cases), norm, parseCode, detectIntent, analyze, copilotFor: (id) => copilotFor(findCase(id)),
  createCase, replyCase, noteCase, resolveCase, reopenCase, takeCase, payInvoice, median,
  tour: { steps: () => TOUR.map((s) => s.title), index: () => tourIdx, open: () => tourOn, busy: () => tourBusy },
  gallery: { publish: () => { const r = publishGallery(); if (r.ok) { save(); refreshGallery(); } return r; }, items: () => S.gallery.items, published: () => S.gallery.published,
    set: (id, patch) => { Object.assign(gFind(id), patch); save(); if (VIEW === 'galeria') renderGallery(); }, cars: () => CARS.length, idbName: IDB_NAME }
};
})();
