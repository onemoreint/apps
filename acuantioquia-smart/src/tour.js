/* =====================================================================
   12. RECORRIDO GUIADO (para presentar en una videollamada)
   Un panel flotante que lleva al presentador por la historia principal:
   reporte de fuga → código → asesor sin repetir → priorización → respuesta.
   Cada paso tiene un botón «Mostrar» que hace la acción en la demo.
   No envía nada ni guarda datos fuera del navegador.
   ===================================================================== */
const TOUR_TEXT = 'Hay una fuga frente a mi casa';
const sleep = (ms) => new Promise((r) => setTimeout(r, FX ? ms : 0));
let tourOn = false, tourIdx = 0, tourBusy = false;

/* Caso de la historia: el caso activo del chat, si existe y no está resuelto. */
function tourCase() {
  const c = activeCase();
  return c && c.status !== 'resuelto' ? c : null;
}
async function typeInto(el, text) {
  el.value = '';
  el.dispatchEvent(new Event('input', { bubbles: true }));
  for (const ch of text) {
    el.value += ch;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(45);
  }
}
async function tourReport() {
  const inp = $('#ask-input');
  const text = (inp && inp.value.trim()) || TOUR_TEXT;
  if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
  if (!chat().log.length) greet();
  resetToMenu(true);
  go('aqua');
  await sleep(400);
  for (const msg of [text, 'Las Palmas Demo', 'Entrada del conjunto', 'Confirmar']) {
    handleInput(msg);
    await sleep(900);
  }
  return tourCase();
}
async function needCase() {
  return tourCase() || tourReport();
}
function spot(sel) {
  const el = $(sel);
  if (!el) return;
  el.scrollIntoView({ block: 'center', behavior: FX ? 'smooth' : 'auto' });
  el.classList.remove('tour-spot'); void el.offsetWidth; el.classList.add('tour-spot');
  setTimeout(() => el.classList.remove('tour-spot'), 2600);
}

const TOUR = [
  { view: 'panel', title: 'Antes de empezar',
    show: 'Restablece la demo para empezar con los ocho casos de ejemplo y una conversación limpia.',
    say: 'Comparte esta pestaña en la videollamada. Todo lo que verán usa datos ficticios.',
    btn: 'Restablecer demo', run: async () => { go('panel'); await sleep(200); $('#reset-demo').click(); } },
  { view: 'portal', title: 'El usuario lo dice con sus palabras',
    show: 'En el portal, la persona escribe como habla y AQUA reconoce que es un daño.',
    say: 'No hay menús que aprender: basta con escribir «hay una fuga frente a mi casa».',
    btn: 'Escribir el reporte', run: async () => { go('portal'); await sleep(300); spot('#ask'); await typeInto($('#ask-input'), TOUR_TEXT); } },
  { view: 'aqua', title: 'Reporte guiado y código de seguimiento',
    show: 'AQUA pide el sector y el punto exacto, confirma y entrega un código.',
    say: 'En menos de un minuto el usuario tiene su código, sin llamar ni esperar en WhatsApp.',
    btn: 'Hacer el reporte', run: async () => { await tourReport(); } },
  { view: 'aqua', title: 'Pasa a un asesor sin repetir nada',
    show: 'El usuario pide un asesor y el caso pasa con toda la conversación.',
    say: 'El asesor recibe qué pasó, dónde y desde cuándo. El usuario no repite su historia.',
    btn: 'Pedir un asesor', run: async () => { await needCase(); go('aqua'); await sleep(300); handleInput('Hablar con un asesor'); } },
  { view: 'panel', title: 'El equipo prioriza con el copiloto',
    show: 'En la bandeja, el caso aparece prioritario. El copiloto lo resume y avisa de casos parecidos en el sector.',
    say: 'El equipo ve primero lo urgente y no tiene que leer toda la conversación.',
    btn: 'Abrir el caso', run: async () => { const c = await needCase(); go('panel'); await sleep(200); if (c) selectCase(c.id); await sleep(300); spot('#d-ai'); } },
  { view: 'panel', title: 'El asesor responde desde la bandeja',
    show: 'El asesor revisa la respuesta sugerida y la envía. Las notas internas nunca llegan al usuario.',
    say: 'La sugerencia ayuda, pero una persona revisa y decide qué se envía.',
    btn: 'Responder al usuario', run: async () => {
      const c = await needCase(); if (!c) return;
      go('panel'); await sleep(200);
      if (S.panel.selected !== c.id) selectCase(c.id);
      await sleep(200);
      const sugg = $('#use-sugg');
      if (sugg) { spot('#d-ai'); sugg.click(); await sleep(1200); spot('#reply-send'); await sleep(500); $('#reply-send').click(); }
      else if (replyCase(c.id, S.panel.actingAs, 'Recibimos tu reporte y un equipo de ejemplo revisará el punto.')) commit();
    } },
  { view: 'aqua', title: 'El usuario ve la respuesta en el mismo chat',
    show: 'La respuesta llega a la misma conversación, con el código, el estado y quién lo atiende.',
    say: 'Mismo hilo, mismo código: el usuario sabe en qué va su caso sin volver a preguntar.',
    btn: 'Ver el chat del usuario', run: async () => { go('aqua'); await sleep(300); const log = $('#log'); log.scrollTop = log.scrollHeight; spot('.aqua-side'); } },
  { view: 'panel', title: 'Indicadores para medir el piloto',
    show: 'Los indicadores se calculan desde los casos, incluida la espera hasta la primera respuesta humana.',
    say: 'Así mediríamos un piloto con datos reales, sin prometer porcentajes antes de medir.',
    btn: 'Ver indicadores', run: async () => { go('panel'); await sleep(300); spot('.metrics'); } },
  { view: 'propuesta', title: 'Propuesta y siguiente paso',
    show: 'Piloto sugerido de 30 días, sujeto a acuerdo, y requisitos para pasar a producción.',
    say: 'Me gustaría conocer su operación actual y definir juntos si un piloto tiene sentido.',
    btn: 'Abrir la propuesta', run: async () => { go('propuesta'); } }
];

/* El panel se ubica del lado que menos tapa en cada vista. */
function tourSide() {
  const box = $('#tour');
  if (box) box.dataset.side = VIEW === 'panel' ? 'left' : 'right';
}
function renderTour() {
  const box = $('#tour');
  tourSide();
  document.body.classList.toggle('touring', tourOn);
  $('#tour-open').setAttribute('aria-expanded', String(tourOn));
  box.hidden = !tourOn;
  if (!tourOn) return;
  const s = TOUR[tourIdx];
  box.textContent = '';
  box.append(
    h('div', { class: 'tour-head' },
      h('span', { class: 'tour-count' }, 'Paso ' + (tourIdx + 1) + ' de ' + TOUR.length),
      h('button', { class: 'tour-x', type: 'button', id: 'tour-close', 'aria-label': 'Cerrar recorrido', onclick: () => toggleTour(false) }, icon('x', 'sm'))),
    h('div', { class: 'tour-bar', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.round((tourIdx + 1) / TOUR.length * 100) + '%' })),
    h('h2', { id: 'tour-title' }, s.title),
    h('p', null, s.show),
    h('p', { class: 'tour-say' }, h('b', null, 'Qué decir: '), s.say),
    h('div', { class: 'tour-actions' },
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', id: 'tour-run', disabled: tourBusy ? '' : null, onclick: runStep },
        icon(tourBusy ? 'clock' : 'play', 'sm'), tourBusy ? 'Mostrando…' : s.btn)),
    h('div', { class: 'tour-nav' },
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'tour-prev', disabled: tourIdx === 0 || tourBusy ? '' : null, onclick: () => stepTo(tourIdx - 1) }, icon('left', 'sm'), 'Anterior'),
      tourIdx < TOUR.length - 1
        ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'tour-next', disabled: tourBusy ? '' : null, onclick: () => stepTo(tourIdx + 1) }, 'Siguiente', icon('right', 'sm'))
        : h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'tour-end', onclick: () => toggleTour(false) }, icon('check', 'sm'), 'Terminar')));
}
function stepTo(i) {
  if (tourBusy) return;
  tourIdx = Math.max(0, Math.min(TOUR.length - 1, i));
  renderTour();
  const t = $('#tour-run'); if (t) t.focus();
}
async function runStep() {
  if (tourBusy) return;
  tourBusy = true; renderTour();
  try { await TOUR[tourIdx].run(); } catch (e) { if (window.console) console.warn('recorrido', e); toast('No se pudo mostrar este paso. Usa los botones de la demo.'); }
  tourBusy = false;
  if (tourIdx < TOUR.length - 1) tourIdx += 1;
  renderTour();
  const n = $('#tour-run'); if (n && tourOn) n.focus({ preventScroll: true });
}
function toggleTour(on) {
  tourOn = on === undefined ? !tourOn : on;
  if (tourOn && tourIdx >= TOUR.length - 1) tourIdx = 0;
  renderTour();
  if (tourOn) { const t = $('#tour-run'); if (t) t.focus({ preventScroll: true }); }
  else $('#tour-open').focus({ preventScroll: true });
}
function initTour() {
  $('#tour-open').addEventListener('click', () => toggleTour());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tourOn && !document.querySelector('dialog[open]')) toggleTour(false);
  });
}
