/* =====================================================================
   GALERÍA · Carrusel «Obras y proyectos», galería interna y publicación simulada
   (se inserta dentro del IIFE de app.js; comparte h, icon, S, save, toast…)
   ===================================================================== */
const GCATS = ['Acueducto', 'Alcantarillado', 'Aseo', 'Obras', 'Comunidad'];
const G_TYPES = { 'image/jpeg': 'JPEG', 'image/png': 'PNG', 'image/webp': 'WebP' };
const G_MAX = 8 * 1024 * 1024;
const G_BATCH = 12;
const IDB_NAME = 'acuantioquia-smart-demo-files';
const G_STATE = { visible: 'Lista para publicar', borrador: 'Borrador', oculto: 'Oculta', papelera: 'En papelera' };

const G_SEEDS = [
  { id: 'g1', art: 'planta', cat: 'Acueducto', title: 'Planta de tratamiento de ejemplo', sector: 'centro', date: '2026-10-14',
    desc: 'Tanques de sedimentación y caseta de operación en una planta ilustrada.', alt: 'Ilustración de una planta de tratamiento con tres tanques circulares al pie de las montañas' },
  { id: 'g2', art: 'tanque', cat: 'Acueducto', title: 'Tanque de almacenamiento en ladera', sector: 'altoverde', date: '2026-09-02',
    desc: 'Tanque elevado que abastece por gravedad a un sector ficticio.', alt: 'Ilustración de un tanque cilíndrico en una ladera con una tubería que baja hacia las casas' },
  { id: 'g3', art: 'antes', cat: 'Obras', title: 'Cambio de tubería · antes', sector: 'mirador', date: '2026-08-11', pair: 'g4', role: 'antes',
    desc: 'Zanja abierta con la tubería antigua expuesta, antes de la reposición.', alt: 'Ilustración de una calle con una zanja abierta, un tubo viejo roto y conos de seguridad' },
  { id: 'g4', art: 'despues', cat: 'Obras', title: 'Cambio de tubería · después', sector: 'mirador', date: '2026-09-20', pair: 'g3', role: 'despues',
    desc: 'La misma calle con la tubería nueva instalada y el pavimento repuesto.', alt: 'Ilustración de la misma calle con pavimento nuevo, andén reparado y jardineras' },
  { id: 'g5', art: 'colector', cat: 'Alcantarillado', title: 'Colector de alcantarillado', sector: 'rioclaro', date: '2026-07-28',
    desc: 'Inspección de un colector de gran diámetro en una ilustración de ejemplo.', alt: 'Ilustración del interior de un colector circular con agua que fluye hacia el fondo' },
  { id: 'g6', art: 'sumidero', cat: 'Alcantarillado', title: 'Limpieza de sumideros', sector: 'palmas', date: '2026-11-05',
    desc: 'Mantenimiento preventivo de sumideros antes de la temporada de lluvias.', alt: 'Ilustración de una calle con dos rejillas de sumidero y una nube de lluvia' },
  { id: 'g7', art: 'camion', cat: 'Aseo', title: 'Ruta de recolección', sector: 'centro', date: '2026-11-18',
    desc: 'Vehículo recolector en su recorrido por un barrio ficticio.', alt: 'Ilustración de un camión recolector en una calle con edificios bajos' },
  { id: 'g8', art: 'reciclaje', cat: 'Aseo', title: 'Punto de separación en la fuente', sector: 'parque', date: '2026-10-30',
    desc: 'Canecas blanca, negra y verde para separar residuos.', alt: 'Ilustración de tres canecas de colores blanco, negro y verde en un parque' },
  { id: 'g9', art: 'comunidad', cat: 'Comunidad', title: 'Siembra junto a la quebrada', sector: 'rioclaro', date: '2026-11-25',
    desc: 'Jornada comunitaria de siembra en la ribera de una quebrada ilustrada.', alt: 'Ilustración de personas sembrando árboles a la orilla de una quebrada' }
];
/* Inventario inicial: las 9 imágenes de la galería actual de acuantioquia.com/acueducto (solo referencias, no se descargan).
   En el sitio aparecen con texto alternativo vacío. Se publican solo con original y permiso confirmados. */
const G_INVENTORY = [
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/Diseno-sin-titulo-2026-01-19T083323.905.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 1', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/Diseno-sin-titulo-2026-01-19T083417.594.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 2', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/Diseno-sin-titulo-2026-01-19T083543.602.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 3', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-6-1024x577.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 4', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-7-1024x577.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 5', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-8-1024x577.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 6', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-9-1024x577.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 7', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-3-1024x577.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 8', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' },
  { origen: 'https://acuantioquia.com/wp-content/uploads/2026/01/PORTAFOLIO-ANTIOQUENA-DE-AGUAS-Y-ASEO.pdf-2-1024x577.png', servicio: 'Acueducto', titulo: 'Galería de acueducto · imagen 9', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' }
];

/* ---------- Ilustraciones SVG propias ---------- */
const ART_CACHE = {};
function art(kind) {
  if (ART_CACHE[kind]) return ART_CACHE[kind];
  const sky = '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe9f2"/><stop offset="1" stop-color="#eef7f9"/></linearGradient></defs><rect width="1600" height="900" fill="url(#s)"/>';
  const mts = '<path d="M0 470 220 300 420 430 640 250 860 410 1080 270 1300 420 1600 300V900H0Z" fill="#7fb3a8"/><path d="M0 560 260 430 500 540 760 420 1020 540 1300 450 1600 530V900H0Z" fill="#4f9483"/>';
  const ground = '<rect y="640" width="1600" height="260" fill="#3f7f6c"/>';
  const road = '<rect y="660" width="1600" height="240" fill="#6f7a80"/><rect y="650" width="1600" height="16" fill="#c9d1d4"/>';
  const S = {
    planta: sky + mts + ground + '<rect x="230" y="500" width="260" height="180" rx="10" fill="#f3f8fa"/><rect x="270" y="540" width="60" height="60" fill="#073653"/><rect x="370" y="540" width="80" height="140" fill="#006D70"/>' +
      [620, 900, 1180].map((x) => `<ellipse cx="${x}" cy="700" rx="150" ry="46" fill="#d7e3e7"/><ellipse cx="${x}" cy="690" rx="126" ry="34" fill="#3aa7b8"/>`).join(''),
    tanque: sky + mts + '<path d="M0 900V620Q700 420 1600 640V900Z" fill="#4c8a5d"/><rect x="820" y="380" width="300" height="260" rx="14" fill="#e6eef1"/><ellipse cx="970" cy="380" rx="150" ry="36" fill="#cbd8dd"/><rect x="840" y="470" width="260" height="14" fill="#006D70"/>' +
      '<path d="M960 640C900 720 700 760 420 820" stroke="#073653" stroke-width="18" fill="none"/>' + [120, 230, 340].map((x) => `<rect x="${x}" y="760" width="90" height="80" fill="#f3f8fa"/><path d="M${x - 10} 765l55-45 55 45z" fill="#b5523b"/>`).join(''),
    antes: sky + mts + road + '<path d="M0 760h1600v70H0z" fill="#7a5a3a"/><path d="M0 775h1600v40H0z" fill="#5c4128"/><rect x="80" y="782" width="640" height="26" rx="13" fill="#8c6a4f"/><rect x="760" y="782" width="700" height="26" rx="13" fill="#8c6a4f"/><path d="M720 770l30 25-30 25z" fill="#3aa7b8"/>' +
      [300, 900, 1300].map((x) => `<path d="M${x} 740l30-90 30 90z" fill="#F5A524"/><rect x="${x + 6}" y="690" width="48" height="10" fill="#fff"/>`).join('') + '<path d="M1080 760q80-90 170 0z" fill="#9b7b5a"/>',
    despues: sky + mts + road + '<rect y="770" width="1600" height="50" fill="#5b666c"/><rect x="0" y="788" width="1600" height="8" fill="#e8eef0" opacity=".8"/>' +
      [200, 600, 1000, 1400].map((x) => `<rect x="${x - 50}" y="600" width="100" height="50" rx="8" fill="#8a6b4f"/><circle cx="${x}" cy="580" r="46" fill="#3f9a59"/>`).join(''),
    colector: '<rect width="1600" height="900" fill="#20303a"/><circle cx="800" cy="450" r="520" fill="#4b5d66"/><circle cx="800" cy="450" r="420" fill="#2d3c44"/><circle cx="800" cy="450" r="160" fill="#18242b"/>' +
      '<path d="M380 700Q800 560 1220 700L1060 820Q800 760 540 820Z" fill="#3aa7b8" opacity=".85"/><path d="M520 760q140-30 280 0t280 0" stroke="#bfeff0" stroke-width="8" fill="none"/>' +
      [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${480 + i * 110}" y="210" width="12" height="40" fill="#F5A524" opacity=".7"/>`).join(''),
    sumidero: '<rect width="1600" height="900" fill="#b9cbd3"/><path d="M200 140q120-80 240 0q90-40 150 30H160z" fill="#8aa1ad"/>' + [260, 340, 420, 500].map((x) => `<path d="M${x} 230l-20 60" stroke="#3aa7b8" stroke-width="8"/>`).join('') +
      road.replace('y="660"', 'y="420"').replace('height="240"', 'height="480"').replace('y="650"', 'y="410"') +
      [380, 1080].map((x) => `<rect x="${x}" y="600" width="200" height="120" rx="8" fill="#2f3a40"/>` + [0, 1, 2, 3, 4].map((i) => `<rect x="${x + 20 + i * 36}" y="616" width="16" height="88" fill="#59656b"/>`).join('')).join(''),
    camion: sky + mts + road + '<rect x="420" y="500" width="560" height="220" rx="16" fill="#006D70"/><rect x="980" y="560" width="200" height="160" rx="14" fill="#073653"/><rect x="1010" y="585" width="120" height="60" rx="6" fill="#cfe9f2"/>' +
      [540, 860, 1100].map((x) => `<circle cx="${x}" cy="730" r="52" fill="#1f2a30"/><circle cx="${x}" cy="730" r="20" fill="#9aa7ad"/>`).join('') + '<rect x="460" y="540" width="480" height="20" fill="#2aa3a6"/>',
    reciclaje: sky + mts + ground + [['#ffffff', 420], ['#2b2f33', 720], ['#2f9a4f', 1020]].map(([c, x]) => `<rect x="${x}" y="470" width="180" height="250" rx="16" fill="${c}" stroke="#073653" stroke-width="6"/><rect x="${x - 10}" y="450" width="200" height="34" rx="10" fill="${c}" stroke="#073653" stroke-width="6"/>`).join('') +
      '<circle cx="240" cy="560" r="90" fill="#3f9a59"/><rect x="230" y="600" width="20" height="120" fill="#6b4f35"/>',
    comunidad: sky + mts + ground + '<path d="M0 760Q400 690 800 760T1600 740V840Q1200 800 800 840T0 840Z" fill="#3aa7b8"/>' +
      [260, 520, 1080, 1340].map((x, i) => `<rect x="${x - 8}" y="${560 - i % 2 * 30}" width="16" height="${90 + i % 2 * 30}" fill="#6b4f35"/><circle cx="${x}" cy="${540 - i % 2 * 30}" r="${50 + i % 2 * 12}" fill="#3f9a59"/>`).join('') +
      [700, 820, 940].map((x, i) => `<circle cx="${x}" cy="${560 + i * 6}" r="26" fill="#073653"/><rect x="${x - 30}" y="${590 + i * 6}" width="60" height="100" rx="24" fill="${['#F5A524', '#006D70', '#b5523b'][i]}"/>`).join(''),
    faltante: '<rect width="1600" height="900" fill="#e3edf2"/><path d="M640 330h320v240H640z" fill="none" stroke="#7a95a3" stroke-width="16"/><path d="M640 570l110-120 80 80 60-60 70 100" fill="none" stroke="#7a95a3" stroke-width="16"/>'
  };
  const label = kind === 'faltante' ? 'Archivo de prueba no disponible en este navegador' : 'Ilustración de ejemplo';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">' + (S[kind] || S.faltante) +
    `<rect x="40" y="40" width="${kind === 'faltante' ? 760 : 380}" height="64" rx="32" fill="#073653" opacity=".85"/><text x="72" y="83" font-family="system-ui,Arial,sans-serif" font-size="30" font-weight="700" fill="#fff">${label}</text></svg>`;
  ART_CACHE[kind] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return ART_CACHE[kind];
}

/* ---------- Archivos de prueba: IndexedDB con alternativa en memoria ---------- */
const G_URLS = {};
let idbOK = typeof indexedDB !== 'undefined';
function idbOpen() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function idbDo(mode, fn) {
  return idbOpen().then((db) => new Promise((res, rej) => {
    const tx = db.transaction('files', mode), st = tx.objectStore('files');
    const out = fn(st);
    tx.oncomplete = () => { db.close(); res(out && out.result); };
    tx.onerror = () => { db.close(); rej(tx.error); };
  }));
}
async function putFile(key, blob) {
  G_URLS[key] = URL.createObjectURL(blob);
  if (!idbOK) return 'memoria';
  try { await idbDo('readwrite', (st) => st.put(blob, key)); return 'IndexedDB'; } catch (e) { idbOK = false; return 'memoria'; }
}
async function loadFiles() {
  const keys = S.gallery.items.filter((i) => i.fileKey && !G_URLS[i.fileKey]).map((i) => i.fileKey);
  if (!keys.length || !idbOK) return;
  try {
    for (const k of keys) {
      const blob = await idbDo('readonly', (st) => st.get(k));
      if (blob) G_URLS[k] = URL.createObjectURL(blob);
    }
  } catch (e) { idbOK = false; }
  refreshGallery(true);
}
function wipeFiles() {
  Object.keys(G_URLS).forEach((k) => { URL.revokeObjectURL(G_URLS[k]); delete G_URLS[k]; });
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return new Promise((res) => { const r = indexedDB.deleteDatabase(IDB_NAME); r.onsuccess = r.onerror = r.onblocked = () => res(); });
}
const imgSrc = (it) => it.art ? art(it.art) : (G_URLS[it.fileKey] || art('faltante'));

/* ---------- Modelo: borrador de trabajo y contenido publicado ---------- */
function galleryInitial() {
  const items = G_SEEDS.map((s) => Object.assign({ fx: 50, fy: 50, state: 'visible', kind: 'ejemplo', fileKey: null }, s));
  const g = { items, coverId: 'g1', published: null, inventory: G_INVENTORY.map((r) => Object.assign({}, r)) };
  g.published = snapshot(g, 1);
  return g;
}
function snapshot(g, rev) {
  const visible = g.items.filter((i) => i.state === 'visible');
  const cover = visible.find((i) => i.id === g.coverId) || visible[0] || null;
  const ordered = cover ? [cover].concat(visible.filter((i) => i !== cover)) : [];
  const items = {};
  ordered.forEach((i) => { items[i.id] = { id: i.id, art: i.art, fileKey: i.fileKey, cat: i.cat, title: i.title, sector: i.sector, date: i.date, desc: i.desc, alt: i.alt, fx: i.fx, fy: i.fy, pair: i.pair, role: i.role, kind: i.kind }; });
  return { rev, ids: ordered.map((i) => i.id), coverId: cover ? cover.id : null, items };
}
const publishedList = () => S.gallery.published.ids.map((id) => S.gallery.published.items[id]).filter(Boolean);
const draftList = () => { const d = snapshot(S.gallery, 0); return d.ids.map((id) => d.items[id]); };
function isDirty() {
  const d = snapshot(S.gallery, 0), p = S.gallery.published;
  return JSON.stringify([d.ids, d.items]) !== JSON.stringify([p.ids, p.items]);
}
function publishErrors() {
  return S.gallery.items.filter((i) => i.state === 'visible').flatMap((i) => {
    const e = [];
    if (!String(i.title || '').trim()) e.push({ id: i.id, msg: 'Falta el título.' });
    if (String(i.alt || '').trim().length < 5) e.push({ id: i.id, msg: 'Falta el texto alternativo (mínimo 5 caracteres).' });
    return e;
  });
}
function publishGallery() {
  const errs = publishErrors();
  if (errs.length) return { ok: false, errs };
  S.gallery.published = snapshot(S.gallery, (S.gallery.published.rev || 0) + 1);
  return { ok: true };
}
const gFind = (id) => S.gallery.items.find((i) => i.id === id);

/* =====================================================================
   CARRUSEL REUTILIZABLE (CSS scroll-snap, sin librerías)
   ===================================================================== */
const CARS = [];
let playingCar = null;
function stopAllCarousels() { CARS.forEach((c) => c.stop()); }
function mountCarousel(root, opts) {
  const inst = { root, opts, filter: opts.category || 'Todos', index: 0, timer: null, list: [], rev: -1 };
  root.classList.add('car');
  root.textContent = '';
  const uidp = 'car' + Math.random().toString(36).slice(2, 7);
  const filterBar = opts.filters ? h('div', { class: 'car-filters', role: 'group', 'aria-label': 'Filtrar por categoría' }) : null;
  const track = h('div', { class: 'car-track', id: uidp + '-track' });
  const prev = h('button', { class: 'car-arrow prev', type: 'button', 'aria-label': 'Foto anterior', 'aria-controls': uidp + '-track' }, icon('left'));
  const next = h('button', { class: 'car-arrow next', type: 'button', 'aria-label': 'Foto siguiente', 'aria-controls': uidp + '-track' }, icon('right'));
  const stage = h('div', { class: 'car-stage', tabindex: '0', role: 'region', 'aria-roledescription': 'carrusel', 'aria-label': opts.label + '. Usa las flechas del teclado para cambiar de foto.' }, track, prev, next);
  const counter = h('span', { class: 'car-count', 'aria-hidden': 'true' });
  const play = h('button', { class: 'btn btn-ghost btn-sm car-play', type: 'button', 'aria-pressed': 'false' }, icon('play', 'sm'), h('span', null, 'Reproducir'));
  const zoom = h('button', { class: 'btn btn-ghost btn-sm car-zoom', type: 'button' }, icon('expand', 'sm'), 'Ampliar');
  const controls = h('div', { class: 'car-controls' }, counter, h('span', { class: 'car-spacer' }), play, zoom);
  const info = h('div', { class: 'car-info' });
  const thumbs = h('div', { class: 'car-thumbs', role: 'group', 'aria-label': 'Miniaturas' });
  const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const empty = h('div', { class: 'car-empty', hidden: true });
  root.append(...[filterBar, h('div', { class: 'car-body' }, stage, controls, info, thumbs), empty, live].filter(Boolean));

  inst.stop = () => {
    if (!inst.timer) return;
    clearInterval(inst.timer); inst.timer = null;
    play.setAttribute('aria-pressed', 'false'); play.lastChild.textContent = 'Reproducir';
    play.replaceChild(icon('play', 'sm'), play.firstChild);
  };
  inst.start = () => {
    if (inst.list.length < 2) return;
    stopAllCarousels();
    inst.timer = setInterval(() => inst.goTo(inst.index + 1, { announce: false }), 6000);
    play.setAttribute('aria-pressed', 'true'); play.lastChild.textContent = 'Pausar';
    play.replaceChild(icon('pause', 'sm'), play.firstChild);
  };
  play.addEventListener('click', () => (inst.timer ? inst.stop() : inst.start()));
  // Cualquier interacción detiene la reproducción; se reanuda solo a petición.
  ['pointerdown', 'wheel', 'touchstart'].forEach((ev) => root.addEventListener(ev, (e) => { if (!play.contains(e.target)) inst.stop(); }, { passive: true }));

  const scrollToIndex = (smooth) => {
    const sl = track.children[inst.index];
    if (!sl) return;
    const left = sl.offsetLeft - (track.clientWidth - sl.clientWidth) / 2;
    track.scrollTo({ left, behavior: smooth && FX ? 'smooth' : 'auto' });
  };
  inst.goTo = (i, o) => {
    o = o || {};
    const n = inst.list.length;
    if (!n) return;
    if (o.user) inst.stop();
    inst.index = ((i % n) + n) % n;
    inst.lock = inst.index; inst.lockAt = Date.now();
    scrollToIndex(true);
    paintActive(o.announce !== false);
  };
  prev.addEventListener('click', () => inst.goTo(inst.index - 1, { user: true }));
  next.addEventListener('click', () => inst.goTo(inst.index + 1, { user: true }));
  zoom.addEventListener('click', () => openViewer(inst, inst.index, zoom));
  root.addEventListener('keydown', (e) => {
    if (e.target.matches('input,textarea,select')) return;
    const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (k) { e.preventDefault(); inst.goTo(inst.index + k, { user: true }); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); inst.goTo(e.key === 'Home' ? 0 : inst.list.length - 1, { user: true }); }
  });
  // Deslizamiento táctil: el ajuste lo hace scroll-snap; aquí solo se lee la foto centrada.
  let st = 0;
  const readScroll = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, bd = Infinity;
      [...track.children].forEach((sl, i) => { const d = Math.abs(sl.offsetLeft + sl.clientWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (inst.lock != null) {
        // Desplazamiento programado en curso: espera a que llegue al destino y vuelve a leer.
        const wait = 700 - (Date.now() - inst.lockAt);
        if (best !== inst.lock && wait > 0) { clearTimeout(st); st = setTimeout(readScroll, wait + 20); return; }
        inst.lock = null;
      }
      if (best !== inst.index) { inst.index = best; paintActive(true); }
  };
  track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(readScroll, 110); }, { passive: true });
  ['pointerdown', 'touchstart', 'wheel'].forEach((ev) => track.addEventListener(ev, () => { inst.lock = null; }, { passive: true }));

  function paintActive(announce) {
    const n = inst.list.length, it = inst.list[inst.index];
    if (!it) return;
    counter.textContent = (inst.index + 1) + ' de ' + n;
    [...track.children].forEach((sl, i) => { sl.classList.toggle('active', i === inst.index); sl.setAttribute('aria-hidden', String(i !== inst.index)); sl.querySelector('button').tabIndex = i === inst.index ? 0 : -1; });
    [...thumbs.children].forEach((b, i) => b.setAttribute('aria-current', String(i === inst.index)));
    const tb = thumbs.children[inst.index];
    if (tb) thumbs.scrollTo({ left: tb.offsetLeft - thumbs.clientWidth / 2 + tb.clientWidth / 2, behavior: 'auto' });
    info.textContent = '';
    info.append(
      h('div', { class: 'car-meta' }, h('span', { class: 'chip st-asignado' }, it.cat), h('span', { class: 'small muted' }, (it.sector ? sectorName(it.sector) + ' · ' : '') + gDate(it.date)),
        h('span', { class: 'chip pr-normal' }, it.kind === 'ejemplo' ? 'Ilustración de ejemplo' : 'Foto de prueba')),
      h('h3', null, it.title),
      it.desc ? h('p', null, it.desc) : null);
    const partner = it.pair && inst.list.find((x) => x.id === it.pair) || (it.pair && opts.source().find((x) => x.id === it.pair));
    if (partner) {
      const before = it.role === 'antes' ? it : partner, after = it.role === 'antes' ? partner : it;
      info.append(comparator(before, after));
    }
    if (announce) live.textContent = 'Foto ' + (inst.index + 1) + ' de ' + n + ': ' + it.title;
  }

  inst.render = () => {
    inst.stop();
    const all = opts.source();
    inst.rev = S.gallery.published.rev;
    if (filterBar) {
      filterBar.textContent = '';
      ['Todos'].concat(GCATS).forEach((c) => {
        const count = c === 'Todos' ? all.length : all.filter((i) => i.cat === c).length;
        filterBar.appendChild(h('button', { type: 'button', class: 'car-filter', 'aria-pressed': String(inst.filter === c), onclick: () => { inst.filter = c; inst.index = 0; inst.render(); track.scrollLeft = 0; } }, c, h('span', { class: 'n' }, String(count))));
      });
    }
    inst.list = inst.filter === 'Todos' ? all : all.filter((i) => i.cat === inst.filter);
    const body = root.querySelector('.car-body');
    empty.textContent = '';
    if (!inst.list.length) {
      body.hidden = true; empty.hidden = false;
      if (!all.length) empty.append(h('p', null, 'Aún no hay fotos publicadas en esta sección.'));
      else empty.append(h('p', null, 'No hay fotos en «' + inst.filter + '».'),
        h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => { inst.filter = 'Todos'; inst.index = 0; inst.render(); } }, 'Ver todos'));
      return;
    }
    body.hidden = false; empty.hidden = true;
    inst.index = Math.min(inst.index, inst.list.length - 1);
    track.textContent = ''; thumbs.textContent = '';
    inst.list.forEach((it, i) => {
      const b = h('button', { type: 'button', class: 'car-frame', 'aria-label': 'Ampliar foto ' + (i + 1) + ' de ' + inst.list.length + ': ' + it.title, onclick: (e) => { if (i !== inst.index) { inst.goTo(i, { user: true }); return; } openViewer(inst, i, e.currentTarget); } },
        h('img', { src: imgSrc(it), alt: it.alt, width: '1600', height: '900', loading: i < 2 ? 'eager' : 'lazy', decoding: 'async', style: 'object-position:' + it.fx + '% ' + it.fy + '%' }));
      track.appendChild(h('figure', { class: 'car-slide', 'aria-roledescription': 'diapositiva', 'aria-label': (i + 1) + ' de ' + inst.list.length }, b));
      thumbs.appendChild(h('button', { type: 'button', class: 'car-thumb', 'aria-label': 'Ver foto ' + (i + 1) + ': ' + it.title, onclick: () => inst.goTo(i, { user: true }) },
        h('img', { src: imgSrc(it), alt: '', width: '96', height: '54', loading: 'lazy', decoding: 'async', style: 'object-position:' + it.fx + '% ' + it.fy + '%' })));
    });
    const single = inst.list.length === 1;
    prev.hidden = next.hidden = thumbs.hidden = play.hidden = single;
    counter.hidden = false;
    requestAnimationFrame(() => scrollToIndex(false));
    paintActive(false);
  };
  inst.destroy = () => { inst.stop(); const k = CARS.indexOf(inst); if (k >= 0) CARS.splice(k, 1); };
  CARS.push(inst);
  inst.render();
  return inst;
}
function gDate(d) {
  if (!d) return '';
  const t = Date.parse(d + 'T12:00:00-05:00');
  return isNaN(t) ? d : fmtDate(t);
}
function comparator(before, after) {
  const id = 'cmp' + Math.random().toString(36).slice(2, 7);
  const wrap = h('div', { class: 'cmp', style: '--v:50%' },
    h('img', { src: imgSrc(before), alt: 'Antes: ' + before.alt, loading: 'lazy', width: '1600', height: '900' }),
    h('img', { class: 'cmp-after', src: imgSrc(after), alt: 'Después: ' + after.alt, loading: 'lazy', width: '1600', height: '900' }),
    h('span', { class: 'cmp-tag l' }, 'Antes'), h('span', { class: 'cmp-tag r' }, 'Después'), h('span', { class: 'cmp-line', 'aria-hidden': 'true' }));
  const range = h('input', { type: 'range', min: '0', max: '100', value: '50', id, 'aria-valuetext': '50 % después' });
  range.addEventListener('input', () => { wrap.style.setProperty('--v', range.value + '%'); range.setAttribute('aria-valuetext', range.value + ' % después'); });
  return h('div', { class: 'cmp-box' }, h('label', { for: id, class: 'label' }, 'Antes y después: desliza para comparar'), wrap, range);
}

/* ---------- Visor a pantalla completa ---------- */
let VIEW_STATE = null;
function openViewer(inst, i, opener) {
  stopAllCarousels();
  const d = $('#viewer');
  VIEW_STATE = { inst, i, opener };
  paintViewer();
  d.showModal();
  $('#viewer-close').focus();
}
function paintViewer() {
  const { inst, i } = VIEW_STATE, it = inst.list[i], n = inst.list.length;
  const img = $('#viewer-img');
  img.src = imgSrc(it); img.alt = it.alt;
  $('#viewer-cap').textContent = it.title + ' · ' + (i + 1) + ' de ' + n;
  $('#viewer-live').textContent = 'Foto ' + (i + 1) + ' de ' + n + ': ' + it.title;
  $('#viewer-prev').hidden = $('#viewer-next').hidden = n < 2;
}
function viewerStep(k) { if (!VIEW_STATE) return; const n = VIEW_STATE.inst.list.length; VIEW_STATE.i = (VIEW_STATE.i + k + n) % n; paintViewer(); }
function bindViewer() {
  const d = $('#viewer');
  $('#viewer-prev').addEventListener('click', () => viewerStep(-1));
  $('#viewer-next').addEventListener('click', () => viewerStep(1));
  $('#viewer-close').addEventListener('click', () => d.close());
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); viewerStep(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); viewerStep(1); } });
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { const o = VIEW_STATE && VIEW_STATE.opener; VIEW_STATE = null; if (o && o.isConnected) o.focus(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAllCarousels(); });
}

/* ---------- Instancias del portal ---------- */
let carMain = null, carSvc = null;
function initCarousels() {
  carMain = mountCarousel($('#car-main'), { label: 'Obras y proyectos', filters: true, source: publishedList });
  carSvc = mountCarousel($('#car-service'), { label: 'Obras del servicio', filters: false, category: 'Acueducto', source: publishedList });
  document.querySelectorAll('#svc-cat button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('#svc-cat button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    carSvc.filter = b.dataset.cat; carSvc.index = 0; carSvc.render();
    $('#svc-car-title').textContent = 'Obras de ' + b.dataset.cat.toLowerCase();
  }));
}
function refreshGallery(force) {
  CARS.forEach((c) => { if (force || c.rev !== S.gallery.published.rev) c.render(); });
  if (VIEW === 'galeria') renderGallery();
}

/* =====================================================================
   GALERÍA INTERNA (responsable de comunicaciones)
   ===================================================================== */
let gTab = 'activas';
let gErrors = [];
let dragId = null;
function gCommit(structural) {
  save();
  if (structural) renderGallery(); else renderGalleryStatus();
}
function renderGalleryStatus() {
  const dirty = isDirty();
  const st = $('#g-status');
  st.textContent = '';
  st.append(h('span', { class: 'chip ' + (dirty ? 'pr-alta' : 'st-resuelto') }, dirty ? 'Hay cambios sin publicar' : 'Todo publicado'),
    h('span', { class: 'small muted' }, 'Publicadas: ' + S.gallery.published.ids.length + ' · Portada publicada: ' + ((S.gallery.published.items[S.gallery.published.coverId] || {}).title || 'ninguna')));
  const counts = { activas: S.gallery.items.filter((i) => i.state === 'visible' || i.state === 'borrador').length, ocultas: S.gallery.items.filter((i) => i.state === 'oculto').length, papelera: S.gallery.items.filter((i) => i.state === 'papelera').length };
  document.querySelectorAll('#g-tabs button').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.tab === gTab)); b.querySelector('.n').textContent = counts[b.dataset.tab]; });
}
function renderGallery() {
  renderGalleryStatus();
  const list = $('#g-list');
  list.textContent = '';
  const items = S.gallery.items.filter((i) => gTab === 'activas' ? (i.state === 'visible' || i.state === 'borrador') : gTab === 'ocultas' ? i.state === 'oculto' : i.state === 'papelera');
  if (!items.length) list.appendChild(h('li', { class: 'card empty' }, gTab === 'papelera' ? 'La papelera está vacía.' : gTab === 'ocultas' ? 'No hay fotos ocultas.' : 'Selecciona fotos para empezar.'));
  const coverEff = (S.gallery.items.find((i) => i.id === S.gallery.coverId && i.state === 'visible') || S.gallery.items.find((i) => i.state === 'visible') || {}).id;
  items.forEach((it) => {
    const errs = gErrors.filter((e) => e.id === it.id);
    const thumb = h('img', { src: imgSrc(it), alt: '', width: '320', height: '180', loading: 'lazy', style: 'object-position:' + it.fx + '% ' + it.fy + '%' });
    const fid = (k) => 'g-' + it.id + '-' + k;
    const field = (k, label, el) => h('div', { class: 'field' + (k === 'alt' || k === 'desc' ? ' full' : '') }, h('label', { for: fid(k) }, label), el);
    const txt = (k, max) => { const el = h('input', { class: 'input', id: fid(k), maxlength: String(max), value: it[k] || '' }); el.addEventListener('input', () => { it[k] = el.value; gCommit(false); }); return el; };
    const alt = h('textarea', { class: 'input', id: fid('alt'), maxlength: '200', rows: '2', 'aria-describedby': fid('alth') }); alt.value = it.alt || '';
    alt.addEventListener('input', () => { it.alt = alt.value; gCommit(false); });
    const sel = (k, opts) => { const el = h('select', { class: 'input', id: fid(k) }, opts.map(([v, t]) => h('option', { value: v }, t))); el.value = it[k] || ''; el.addEventListener('change', () => { it[k] = el.value; gCommit(false); }); return el; };
    const rng = (k, label) => { const el = h('input', { type: 'range', min: '0', max: '100', value: String(it[k]), id: fid(k), 'aria-valuetext': it[k] + ' %' }); el.addEventListener('input', () => { it[k] = +el.value; el.setAttribute('aria-valuetext', el.value + ' %'); thumb.style.objectPosition = it.fx + '% ' + it.fy + '%'; gCommit(false); }); return h('div', { class: 'field' }, h('label', { for: fid(k) }, label), el); };
    const act = (label, ic, fn, extra) => h('button', Object.assign({ type: 'button', class: 'btn btn-ghost btn-sm', onclick: fn }, extra || {}), icon(ic, 'sm'), label);
    const idx = S.gallery.items.indexOf(it);
    const actions = it.state === 'papelera'
      ? [act('Recuperar', 'reset', () => { it.state = it.prevState || 'borrador'; delete it.prevState; toast('Foto recuperada'); gCommit(true); }, { 'data-act': 'recover' })]
      : [
        act('Subir', 'up', () => moveItem(it.id, -1), { 'data-act': 'up', 'aria-label': 'Subir ' + it.title, disabled: idx === 0 || null }),
        act('Bajar', 'down', () => moveItem(it.id, 1), { 'data-act': 'down', 'aria-label': 'Bajar ' + it.title, disabled: idx === S.gallery.items.length - 1 || null }),
        it.state !== 'oculto' ? act(coverEff === it.id ? 'Es la portada' : 'Usar como portada', 'star', () => { S.gallery.coverId = it.id; if (it.state === 'borrador') it.state = 'visible'; toast('Portada cambiada. Publica para verla en el portal.'); gCommit(true); }, { 'data-act': 'cover', disabled: coverEff === it.id || null }) : null,
        it.state === 'borrador' ? act('Marcar lista', 'check', () => { it.state = 'visible'; gCommit(true); }, { 'data-act': 'ready' }) : null,
        it.state === 'visible' ? act('Volver a borrador', 'note', () => { it.state = 'borrador'; gCommit(true); }, { 'data-act': 'draft' }) : null,
        it.state === 'oculto' ? act('Mostrar', 'eye', () => { it.state = 'visible'; gCommit(true); }, { 'data-act': 'show' }) : act('Ocultar', 'eyeoff', () => { it.state = 'oculto'; gCommit(true); }, { 'data-act': 'hide' }),
        act('Papelera', 'trash', () => { it.prevState = it.state; it.state = 'papelera'; toast('Foto enviada a la papelera. Puedes recuperarla.'); gCommit(true); }, { 'data-act': 'trash' })
      ];
    const li = h('li', { class: 'card g-item', 'data-id': it.id, draggable: gTab === 'activas' ? 'true' : null },
      h('div', { class: 'g-thumb' }, thumb,
        h('div', { class: 'g-badges' }, h('span', { class: 'chip ' + (it.state === 'visible' ? 'st-resuelto' : it.state === 'borrador' ? 'pr-alta' : 'st-recibido') }, G_STATE[it.state]),
          coverEff === it.id ? h('span', { class: 'chip st-asignado' }, icon('star', 'sm'), 'Portada') : null,
          h('span', { class: 'chip pr-normal' }, it.kind === 'ejemplo' ? 'Ilustración de ejemplo' : 'Foto de prueba')),
        gTab === 'activas' ? h('span', { class: 'g-grip', 'aria-hidden': 'true', title: 'Arrastra para reordenar' }, icon('grip', 'sm')) : null),
      h('div', { class: 'g-fields' },
        field('title', 'Título', txt('title', 80)),
        field('cat', 'Categoría', sel('cat', GCATS.map((c) => [c, c]))),
        field('sector', 'Sector de ejemplo', sel('sector', [['', 'Sin sector']].concat(SECTORS.map((s) => [s.id, s.name])))),
        field('desc', 'Descripción breve', txt('desc', 160)),
        field('alt', 'Texto alternativo', alt),
        h('p', { class: 'small muted full', id: fid('alth') }, 'Describe lo que se ve para quien no puede ver la imagen.'),
        h('div', { class: 'g-crop full' }, rng('fx', 'Punto de recorte horizontal'), rng('fy', 'Punto de recorte vertical')),
        errs.length ? h('p', { class: 'err full', role: 'alert' }, errs.map((e) => e.msg).join(' ')) : null),
      h('div', { class: 'g-actions' }, actions));
    li.addEventListener('dragstart', (e) => { if (e.target.closest('input,textarea,select')) { e.preventDefault(); return; } dragId = it.id; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
    li.addEventListener('dragend', () => { li.classList.remove('dragging'); dragId = null; });
    li.addEventListener('dragover', (e) => { if (dragId && dragId !== it.id) { e.preventDefault(); li.classList.add('drop'); } });
    li.addEventListener('dragleave', () => li.classList.remove('drop'));
    li.addEventListener('drop', (e) => { e.preventDefault(); li.classList.remove('drop'); if (dragId) reorderTo(dragId, it.id); });
    list.appendChild(li);
  });
  renderInventory();
}
function moveItem(id, k) {
  const arr = S.gallery.items, i = arr.findIndex((x) => x.id === id), j = i + k;
  if (i < 0 || j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  gCommit(true);
  const btn = document.querySelector('.g-item[data-id="' + id + '"] [data-act="' + (k < 0 ? 'up' : 'down') + '"]');
  if (btn && !btn.disabled) btn.focus();
  $('#g-live').textContent = 'Foto movida a la posición ' + (j + 1);
}
function reorderTo(fromId, toId) {
  const arr = S.gallery.items, from = arr.findIndex((x) => x.id === fromId), to = arr.findIndex((x) => x.id === toId);
  if (from < 0 || to < 0) return;
  const [m] = arr.splice(from, 1); arr.splice(to, 0, m);
  gCommit(true);
  $('#g-live').textContent = 'Foto movida a la posición ' + (to + 1);
}
async function handleUpload(files) {
  const errs = [], ok = [];
  const arr = [...files];
  if (arr.length > G_BATCH) arr.slice(G_BATCH).forEach((f) => errs.push(f.name + ': supera el máximo de ' + G_BATCH + ' fotos por selección. Súbela en otra tanda.'));
  for (const f of arr.slice(0, G_BATCH)) {
    if (!G_TYPES[f.type]) { errs.push(f.name + ': el formato ' + (f.type || 'desconocido') + ' no se admite. Usa JPEG, PNG o WebP.'); continue; }
    if (!f.size) { errs.push(f.name + ': el archivo está vacío.'); continue; }
    if (f.size > G_MAX) { errs.push(f.name + ': pesa ' + (f.size / 1048576).toFixed(1).replace('.', ',') + ' MB y el máximo es 8 MB. Reduce su tamaño e inténtalo de nuevo.'); continue; }
    const readable = await new Promise((res) => { const u = URL.createObjectURL(f); const im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(true); }; im.onerror = () => { URL.revokeObjectURL(u); res(false); }; im.src = u; });
    if (!readable) { errs.push(f.name + ': no se pudo leer como imagen. Revisa que el archivo no esté dañado.'); continue; }
    ok.push(f);
  }
  let where = 'memoria';
  for (const f of ok) {
    const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    where = await putFile(id, f);
    S.gallery.items.push({ id, fileKey: id, art: null, kind: 'prueba', cat: 'Obras', title: f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 80), sector: '', date: new Date().toISOString().slice(0, 10), desc: '', alt: '', fx: 50, fy: 50, state: 'borrador' });
  }
  const box = $('#g-upload-msg'); box.textContent = '';
  if (ok.length) box.appendChild(h('p', { class: 'result' }, ok.length + (ok.length === 1 ? ' foto cargada' : ' fotos cargadas') + ' como borrador (guardadas en ' + where + '). Completa el texto alternativo y márcalas como listas para publicarlas.'));
  if (errs.length) box.appendChild(h('div', { class: 'notice', role: 'alert' }, icon('alert', 'sm'), h('div', null, h('b', null, errs.length === 1 ? 'Una foto no se cargó:' : errs.length + ' fotos no se cargaron:'), h('ul', null, errs.map((e) => h('li', null, e))))));
  gTab = 'activas';
  gCommit(true);
}
function renderInventory() {
  const box = $('#inv-list');
  box.textContent = '';
  S.gallery.inventory.forEach((r, i) => {
    const fid = (k) => 'inv-' + i + '-' + k;
    const inp = (k, label, max) => { const el = h('input', { class: 'input', id: fid(k), maxlength: String(max), value: r[k] || '' }); el.addEventListener('input', () => { r[k] = el.value; save(); }); return h('div', { class: 'field' + (k === 'origen' ? ' inv-origin' : '') }, h('label', { for: fid(k) }, label), el); };
    const sel = (k, label, opts) => { const el = h('select', { class: 'input', id: fid(k) }, opts.map((o) => h('option', null, o))); el.value = r[k]; el.addEventListener('change', () => { r[k] = el.value; save(); }); return h('div', { class: 'field' }, h('label', { for: fid(k) }, label), el); };
    box.appendChild(h('li', { class: 'card inv-row' },
      inp('origen', 'Origen', 120), sel('servicio', 'Servicio', GCATS), inp('titulo', 'Título', 80), inp('alt', 'Texto alternativo', 200),
      sel('autorizacion', 'Autorización', ['Pendiente', 'Confirmada', 'No autorizada']), sel('revision', 'Estado de revisión', ['Por revisar', 'Revisada', 'Optimizada', 'Descartada']),
      h('button', { type: 'button', class: 'btn btn-danger btn-sm', 'aria-label': 'Quitar fila ' + (i + 1), onclick: () => { S.gallery.inventory.splice(i, 1); save(); renderInventory(); } }, icon('trash', 'sm'), 'Quitar')));
  });
}
function inventoryCSV() {
  const cols = ['origen', 'servicio', 'titulo', 'alt', 'autorizacion', 'revision'];
  const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  return [['Origen', 'Servicio', 'Título', 'Texto alternativo', 'Autorización', 'Estado de revisión'].map(esc).join(';')]
    .concat(S.gallery.inventory.map((r) => cols.map((c) => esc(r[c])).join(';'))).join('\r\n');
}
let pvCars = [];
function openPreview() {
  const d = $('#preview-dlg');
  pvCars.forEach((c) => c.destroy()); pvCars = [];
  pvCars.push(mountCarousel($('#pv-mobile'), { label: 'Vista previa móvil', filters: true, source: draftList }));
  pvCars.push(mountCarousel($('#pv-desktop'), { label: 'Vista previa escritorio', filters: true, source: draftList }));
  d.showModal();
}
function bindGallery() {
  bindViewer();
  const fi = $('#g-file');
  fi.addEventListener('change', () => { if (fi.files.length) handleUpload(fi.files).then(() => { fi.value = ''; }); });
  document.querySelectorAll('#g-tabs button').forEach((b) => b.addEventListener('click', () => { gTab = b.dataset.tab; renderGallery(); }));
  $('#g-preview').addEventListener('click', openPreview);
  $('#preview-close').addEventListener('click', () => $('#preview-dlg').close());
  $('#preview-dlg').addEventListener('close', () => { pvCars.forEach((c) => c.destroy()); pvCars = []; });
  $('#g-publish').addEventListener('click', () => {
    const r = publishGallery();
    gErrors = r.ok ? [] : r.errs;
    if (r.ok) { save(); refreshGallery(); toast('Publicado en la demo: el carrusel y las vistas de servicio ya están actualizados'); }
    else { renderGallery(); toast('No se publicó: revisa ' + (r.errs.length === 1 ? 'el aviso marcado' : 'los ' + r.errs.length + ' avisos marcados')); const f = document.querySelector('.g-item .err'); if (f) f.closest('.g-item').scrollIntoView({ block: 'center' }); }
  });
  $('#inv-add').addEventListener('click', () => { S.gallery.inventory.push({ origen: '', servicio: 'Acueducto', titulo: '', alt: '', autorizacion: 'Pendiente', revision: 'Por revisar' }); save(); renderInventory(); const l = document.querySelectorAll('.inv-row'); const last = l[l.length - 1]; if (last) last.querySelector('input').focus(); });
  $('#inv-csv').addEventListener('click', () => {
    const blob = new Blob(['﻿' + inventoryCSV()], { type: 'text/csv;charset=utf-8' });
    const a = h('a', { href: URL.createObjectURL(blob), download: 'inventario-galeria-acuantioquia-smart.csv' });
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
}
