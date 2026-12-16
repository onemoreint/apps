(function () {
'use strict';
/* ===== CONFIGURACIÓN: edita aquí ===== */
const TEL = '573022917846';
const COLORES = [
  { n: 'Chocolate', t: 'Combina fácil con tonos café, beige y verde.' },
  { n: 'Vino', t: 'Con correas café: es el que más personalidad tiene, ideal con jeans.' },
  { n: 'Café oscuro', t: 'Es sobrio y va con todo.' },
  { n: 'Negro', t: 'Cuerpo negro con correas café: elegante sin verse serio.' },
  { n: 'Café claro', t: 'El clásico vintage, ideal con jeans.' }
];

/* Reseñas REALES de clientes (con su permiso). Copia la línea de ejemplo sin las barras:
   { nombre: 'Nombre', ciudad: 'Ciudad', estrellas: 5, texto: 'Lo que escribió el cliente' }, */
const RESENAS = [
];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const raton = matchMedia('(hover: hover)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rango = (v, a, b) => clamp((v - a) / (b - a));
const suave = t => t * t * (3 - 2 * t);
const mover = quieto ? 'auto' : 'smooth';
const enlaza = (a, m) => { a.href = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(m); a.target = '_blank'; a.rel = 'noopener'; };
const msj = c => `Hola JC Marroquinerías, quiero la Mochila Vintage Urban en color ${c.n.toLowerCase()}. ¿Está disponible?`;
const safe = (fn, n) => { try { fn(); } catch (e) { console.error('[' + n + ']', e); } };

const cuadro = [];
let elige = () => {};

safe(function enlaces() {
  $$('[data-wa]').forEach(a => enlaza(a, a.dataset.wa));
  $$('[data-c]').forEach(a => enlaza(a, msj(COLORES[a.dataset.c])));
}, 'enlaces');

/* Reseñas de EJEMPLO (textos inventados para mostrar el diseño). Siempre salen etiquetadas.
   Desaparecen solas al cargar la primera reseña real en RESENAS, o con MOSTRAR_EJEMPLOS = false */
const MOSTRAR_EJEMPLOS = false;
const EJEMPLOS = [
  { nombre: 'Andrés M. (Ejemplo)', ciudad: 'Medellín, Colombia', estrellas: 5, texto: 'Excelente diseño, el cuero se siente de muy buena calidad y los acabados son impecables. Perfecta para llevar al trabajo.' },
  { nombre: 'Carolina R. (Ejemplo)', ciudad: 'Bogotá, Colombia', estrellas: 5, texto: 'Me encantó el estilo vintage. Es elegante, espaciosa y combina perfectamente con mi ropa.' },
  { nombre: 'Mauricio G. (Ejemplo)', ciudad: 'Cali, Colombia', estrellas: 4, texto: 'Muy buenos materiales y excelentes costuras. Me gustaría que tuvieran más opciones de colores.' },
  { nombre: 'Valentina C. (Ejemplo)', ciudad: 'Barranquilla, Colombia', estrellas: 5, texto: 'La compré como regalo para mi esposo. Le encantó el diseño y la presentación del producto.' },
  { nombre: 'Sebastián L. (Ejemplo)', ciudad: 'Envigado, Colombia', estrellas: 5, texto: 'Una mochila con mucha personalidad. Se nota el cuidado en cada detalle y tiene un estilo muy profesional.' },
  { nombre: 'Ricardo M. (Ejemplo)', ciudad: 'Caracas, Venezuela', estrellas: 5, texto: 'Tremenda mochila. El diseño está espectacular y los detalles del cuero le dan una apariencia exclusiva.' },
  { nombre: 'Mariana F. (Ejemplo)', ciudad: 'Maracay, Venezuela', estrellas: 5, texto: 'Me fascinó el modelo. Es de esas piezas que puedes utilizar tanto para trabajar como para salir.' },
  { nombre: 'Carlos A. (Ejemplo)', ciudad: 'Valencia, Venezuela', estrellas: 4, texto: 'Muy buen diseño y excelente distribución de los compartimientos. Sería genial contar con más tamaños.' },
  { nombre: 'Gabriela P. (Ejemplo)', ciudad: 'Maracaibo, Venezuela', estrellas: 5, texto: 'Bellísima. Me encanta la combinación entre lo clásico y lo moderno. Tiene un estilo diferente.' },
  { nombre: 'Alejandro V. (Ejemplo)', ciudad: 'Barquisimeto, Venezuela', estrellas: 5, texto: 'Una excelente opción para quienes buscamos accesorios elegantes sin perder comodidad.' },
  { nombre: 'Fernando R. (Ejemplo)', ciudad: 'Ciudad de Panamá, Panamá', estrellas: 5, texto: 'El diseño es ideal para reuniones de negocios y para el uso diario. Muy elegante y funcional.' },
  { nombre: 'Isabella M. (Ejemplo)', ciudad: 'David, Panamá', estrellas: 5, texto: 'Me encantan los detalles, especialmente las costuras y los herrajes. Tiene una apariencia premium.' },
  { nombre: 'Daniel S. (Ejemplo)', ciudad: 'Colón, Panamá', estrellas: 4, texto: 'Una propuesta muy interesante de marroquinería. Me gustaría ver más accesorios de esta misma colección.' },
  { nombre: 'Patricia G. (Ejemplo)', ciudad: 'Santiago, Panamá', estrellas: 5, texto: 'Un diseño sofisticado que no pasa de moda. Perfecto para quienes disfrutamos de los accesorios clásicos.' },
  { nombre: 'Roberto C. (Ejemplo)', ciudad: 'San Miguelito, Panamá', estrellas: 5, texto: 'Excelente combinación de elegancia y funcionalidad. Una mochila que destaca por sus detalles.' }
];
safe(function resenas() {
  const demo = !RESENAS.length && MOSTRAR_EJEMPLOS, lista = demo ? EJEMPLOS : RESENAS;
  if (!lista.length) return;
  $('#rvacio').textContent = demo ? 'Reseñas de ejemplo para mostrar el diseño. No son opiniones de clientes reales.' : 'Opiniones de quienes ya compraron con JC Marroquinerías.';
  lista.forEach(r => {
    const a = document.createElement('article'), e = document.createElement('span'), p = document.createElement('p'), b = document.createElement('b');
    e.className = 'est'; e.textContent = '★'.repeat(r.estrellas) + '☆'.repeat(5 - r.estrellas); e.setAttribute('role', 'img'); e.setAttribute('aria-label', r.estrellas + ' de 5 estrellas');
    p.textContent = r.texto; b.textContent = r.nombre + (r.ciudad ? ', ' + r.ciudad : ''); a.append(e, p, b);
    if (demo) { const t = document.createElement('em'); t.textContent = 'Ejemplo'; a.className = 'ej'; a.prepend(t); }
    $('#opin').append(a);
  });
}, 'resenas');

safe(function producto() {
  const vista = $('#vista'), minis = $$('#mini button');
  const actual = () => Math.round(vista.scrollLeft / vista.clientWidth);
  const ir = i => vista.scrollTo({ left: i * vista.clientWidth, behavior: mover });
  elige = (i, foto = true) => {
    const c = COLORES[i]; $$('#col input')[i].checked = true;
    $('#pc').textContent = 'En ' + c.n.toLowerCase() + ' · 302 291 7846';
    $$('[data-sel]').forEach(a => enlaza(a, msj(c))); if (foto) ir(i);
  };
  elige(0, false);
  $('#col').addEventListener('change', e => elige(+e.target.value));
  minis.forEach((b, i) => { b.onclick = () => i < COLORES.length ? elige(i) : ir(i); });
  const marca = () => { const i = actual(); minis.forEach((b, k) => b.setAttribute('aria-current', k === i)); };
  vista.addEventListener('scroll', marca, { passive: true }); marca();
  vista.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); ir(clamp(actual() + d, 0, minis.length - 1)); }
  });
  if (raton) $$('#vista figure').forEach(f => {
    const im = f.querySelector('img');
    f.onpointermove = e => { const r = f.getBoundingClientRect(); im.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; im.style.transform = 'scale(1.9)'; };
    f.onpointerleave = () => { im.style.transform = ''; };
  });
}, 'producto');

/* Afiche de colores: al bajar, una costura cambia la mochila de color */
safe(function colores() {
  const sec = $('#colores'), capas = $$('.capa'), cost = $('#cost'), nom = $('#cnom'), N = ['Café oscuro', 'Negro', 'Café claro'];
  let ult = -1;
  cuadro.push(() => {
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = rango(-(r.top + r.height / 2), -innerHeight * .8, -innerHeight * .25); if (Math.abs(p - ult) < .0005) return; ult = p;
    const w = [suave(rango(p, .12, .42)), suave(rango(p, .6, .9))];
    w.forEach((v, i) => { capas[i + 1].style.clipPath = `inset(0 0 0 ${(1 - v) * 100}%)`; });
    const k = w.findIndex(v => v > 0 && v < 1); cost.style.opacity = k < 0 ? 0 : 1; if (k >= 0) cost.style.left = (1 - w[k]) * 100 + '%';
    const t = N[w[1] > .5 ? 2 : w[0] > .5 ? 1 : 0]; if (nom.textContent !== t) nom.textContent = t;
  });
  requestAnimationFrame(function bucle() { cuadro.forEach(f => f()); requestAnimationFrame(bucle); });
}, 'colores');

safe(function menu() {
  const m = $('#menu'); m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { m.open = false; }));
  document.addEventListener('click', e => { if (!m.contains(e.target)) m.open = false; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') m.open = false; });
}, 'menu');

safe(function entradas() {
  const todo = $$('[data-r],.pos,#med');
  const ver = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add('in'); ver.unobserve(e.target);
  }), { threshold: .05 });
  todo.forEach(e => ver.observe(e));
  setTimeout(() => todo.forEach(e => e.classList.add('in')), 6000);
  const tapan = new Set(), verFijo = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? tapan.add(e.target) : tapan.delete(e.target)); $('#fija').classList.toggle('on', !tapan.size);
  });
  ['#pedir', '.p8 .wa', '#morrales', '#asesor', '#resenas'].forEach(s => verFijo.observe($(s)));
}, 'entradas');

/* Asesor: reglas propias siempre; IA de Claude solo cuando la página se abre dentro de Claude */
safe(function asesor() {
  const log = $('#log'), ops = $('#ops'), q = $('#q'), envio = $('#fm button');
  let ia = null, hist = [], ocupado = false;
  const di = (t, yo) => { const p = document.createElement('p'); p.textContent = t; if (yo) p.className = 'yo'; log.append(p); log.scrollTop = log.scrollHeight; return p; };
  const aWa = (texto, m) => { const a = document.createElement('a'); a.className = 'wa'; a.innerHTML = '<svg aria-hidden="true"><use href="#wa"/></svg>'; a.append(texto); enlaza(a, m); log.append(a); log.scrollTop = log.scrollHeight; };
  const baja = () => { log.scrollTop = log.scrollHeight; };
  const sobre = t => 'Hola JC Marroquinerías, sobre la Mochila Vintage Urban: ' + t;
  const INICIO = ['¿Qué color me queda?', '¿Qué medidas tiene?', '¿Cabe mi portátil?', '¿Hacen envíos?'];
  const ROPA = { 'Formal o de oficina': 3, 'Tonos café y tierra': 0, 'Jeans y casual': 1 };
  const opciones = l => ops.replaceChildren(...l.map(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => pregunta(t); return b; }));
  const limpio = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const REGLAS = [
    [/precio|cuanto (vale|cuesta)|valor|costo|descuento|promo/, 'El precio te lo confirmamos por WhatsApp, junto con la disponibilidad del color que elijas.'],
    [/portatil|laptop|compu|pulgada|cabe|tablet/, 'Tiene bolsillo para portátil. Por fuera mide 42 cm de alto, 34 de ancho y 11 de fondo. Envíanos el modelo o las medidas de tu equipo y te confirmamos si entra.'],
    [/medida|tamano|grande|alto|ancho|mide/, 'Mide 42 cm de alto, 34 cm de ancho y 11 cm de fondo.'],
    [/envio|envian|domicilio|llega|ciudad|demora|entrega/, 'Sí, enviamos a todo Colombia. Dinos tu ciudad por WhatsApp y te confirmamos costo y tiempo.'],
    [/pago|pagar|nequi|tarjeta|transfer/, 'Las formas de pago te las confirmamos por WhatsApp al hacer el pedido.'],
    [/garantia|cambio|devol/, 'Tiene 12 meses de garantía. Por WhatsApp te contamos qué cubre.'],
    [/otro|mas morral|modelo|ejecutivo|catalogo/, 'También tenemos morrales ejecutivos en miel y verde oliva. Los ves en la sección «Más morrales», cada uno con su botón de WhatsApp.'],
    [/material|cuero|piel|sintetic/, 'Es de cuero genuino de Colombia, con hebillas metálicas. Si quieres ver la textura de cerca, pídenos un video por WhatsApp.'],
    [/color/, 'Viene en chocolate, vino, café oscuro, negro con correas café y café claro.'],
    [/disponib|stock|\bhay\b/, 'La disponibilidad se confirma al momento por WhatsApp.']
  ];
  const SISTEMA = `Eres el asesor virtual de JC Marroquinerías (Colombia). Hablas de la Mochila Vintage Urban; si preguntan por otros modelos, remite a la sección «Más morrales» o a WhatsApp, sin dar detalles. Responde en español colombiano, tuteando, máximo 55 palabras, sin markdown ni emojis.
Datos ciertos: colores chocolate, vino, café oscuro, negro (correas café) y café claro. Mide 42 cm de alto, 34 de ancho y 11 de fondo. Cuero genuino de Colombia. Hebillas metálicas, bolsillo para portátil, interior organizado, espalda y correas acolchadas, bolsillos laterales. Envíos a todo Colombia. Garantía de 12 meses (la cobertura se explica por WhatsApp). WhatsApp 302 291 7846.
No des precios, descuentos, formas de pago, plazos de entrega ni existencias: se confirman por WhatsApp. Si no sabes algo, dilo y remite a WhatsApp.`;
  const local = t => { const r = REGLAS.find(x => x[0].test(limpio(t))); di(r ? r[1] : 'Esa te la responde mejor una persona. Te dejo el mensaje listo para WhatsApp.'); aWa('Seguir por WhatsApp', sobre(t)); };
  async function pregunta(t) {
    t = t.trim(); if (!t || ocupado) return; di(t, true);
    if (Object.hasOwn(ROPA, t)) { const c = COLORES[ROPA[t]]; elige(ROPA[t], false); di(`Te recomiendo ${c.n.toLowerCase()}. ${c.t}`); aWa('Pedir en ' + c.n.toLowerCase(), msj(c)); opciones(INICIO); return baja(); }
    if (t === INICIO[0]) { di('¿Cómo te vistes casi siempre?'); opciones(Object.keys(ROPA)); return baja(); }
    if (!ia) return local(t);
    ocupado = envio.disabled = true; const p = di('Pensando…');
    try {
      const u = { role: 'user', content: t };
      const r = await ia([{ role: 'user', content: SISTEMA }, { role: 'assistant', content: 'Listo.' }, ...hist, u], { modelTier: 'quick', cache: false });
      p.textContent = r.text.trim(); hist = [...hist, u, { role: 'assistant', content: r.text }].slice(-8); aWa('Seguir por WhatsApp', sobre(t));
    } catch (e) { p.remove(); if (e && e.code === 'not_granted') ia = null; local(t); }
    ocupado = envio.disabled = false;
  }
  $('#fm').addEventListener('submit', e => { e.preventDefault(); if (ocupado) return; const t = q.value; q.value = ''; pregunta(t); });
  di('Hola, soy el asesor de JC Marroquinerías. ¿Qué quieres saber de la mochila?'); opciones(INICIO);
  if (window.claude && window.claude.use) window.claude.use('sample').then(s => { ia = s; }).catch(() => {});
}, 'asesor');
})();
