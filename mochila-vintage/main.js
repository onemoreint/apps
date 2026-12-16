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
const suave = t => t * t * (3 - 2 * t), sale = t => 1 - (1 - t) ** 3;
const mover = quieto ? 'auto' : 'smooth';
const enlaza = (a, m) => { a.href = 'https://wa.me/' + TEL + '?text=' + encodeURIComponent(m); a.target = '_blank'; a.rel = 'noopener'; };
const msj = c => `Hola JC Marroquinerías, quiero la Mochila Vintage Urban en color ${c.n.toLowerCase()}. ¿Está disponible?`;
const safe = (fn, n) => { try { fn(); } catch (e) { console.error('[' + n + ']', e); } };

/* Física de resortes (stiffness / damping), un solo bucle para toda la página */
const resortes = new Set(), cuadro = [];
function resorte(k, d, fn) {
  const r = { x: 0, v: 0, t: 0,
    a(t) { r.t = t; if (quieto) { r.x = t; fn(t); } else resortes.add(r); },
    paso(dt) {
      for (let i = 0; i < 4; i++) { const h = dt / 4; r.v += (-k * (r.x - r.t) - d * r.v) * h; r.x += r.v * h; }
      if (Math.abs(r.v) < .01 && Math.abs(r.x - r.t) < .001) { r.x = r.t; r.v = 0; resortes.delete(r); }
      fn(r.x);
    } };
  return r;
}

let elige = () => {};

safe(function enlaces() {
  $$('[data-wa]').forEach(a => enlaza(a, a.dataset.wa));
  $$('[data-c]').forEach(a => enlaza(a, msj(COLORES[a.dataset.c])));
}, 'enlaces');

safe(function resenas() {
  if (!RESENAS.length) return;
  $('#rvacio').textContent = 'Opiniones de quienes ya compraron con JC Marroquinerías.';
  RESENAS.forEach(r => {
    const a = document.createElement('article'), e = document.createElement('span'), p = document.createElement('p'), b = document.createElement('b');
    e.className = 'est'; e.textContent = '★'.repeat(r.estrellas); e.setAttribute('role', 'img'); e.setAttribute('aria-label', r.estrellas + ' de 5 estrellas');
    p.textContent = r.texto; b.textContent = r.nombre + (r.ciudad ? ', ' + r.ciudad : ''); a.append(e, p, b); $('#opin').append(a);
  });
}, 'resenas');

safe(function producto() {
  const vista = $('#vista'), minis = $$('#mini button'), ficha = $('#col i');
  const muelle = resorte(280, 22, x => { ficha.style.transform = `translateX(${x * 100}%)`; });
  const actual = () => Math.round(vista.scrollLeft / vista.clientWidth);
  const ir = i => vista.scrollTo({ left: i * vista.clientWidth, behavior: mover });
  elige = (i, foto = true) => {
    const c = COLORES[i]; muelle.a(i); $$('#col input')[i].checked = true;
    $('#cn').textContent = c.n; $('#pc').textContent = 'En ' + c.n.toLowerCase();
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

safe(function magneticos() {
  if (quieto || !raton) return;
  $$('#pedir,#final').forEach(b => {
    let x = 0, y = 0; const p = () => { b.style.transform = `translate(${x}px,${y}px)`; };
    const rx = resorte(280, 18, v => { x = v; p(); }), ry = resorte(280, 18, v => { y = v; p(); });
    b.onpointermove = e => { const r = b.getBoundingClientRect(); rx.a((e.clientX - r.left - r.width / 2) * .05); ry.a((e.clientY - r.top - r.height / 2) * .14); };
    b.onpointerleave = () => { rx.a(0); ry.a(0); };
  });
}, 'magneticos');

/* Escena: el scroll "cose" un color sobre otro
   .20–.38 café oscuro → negro     .58–.76 negro → café claro */
safe(function escena() {
  const sec = $('#colores'), capas = $$('.capa'), cost = $('#cost'), arts = $$('.txt article'), puntos = $$('#hilo button');
  let ult = -1, paso = -1;
  const pinta = p => {
    const w = [[.2, .38], [.58, .76]].map(([a, b]) => suave(rango(p, a, b)));
    w.forEach((v, i) => { capas[i + 1].style.clipPath = `inset(0 0 0 ${(1 - v) * 100}%)`; });
    const k = w.findIndex(v => v > 0 && v < 1);
    cost.style.opacity = k < 0 ? 0 : 1; if (k >= 0) cost.style.left = (1 - w[k]) * 100 + '%';
    const z = 1 + .1 * (1 - sale(rango(p, 0, .2))) + .07 * rango(p, .2, 1);
    capas.forEach(c => { c.firstElementChild.style.transform = `scale(${z})`; });
    const o = [1 - rango(p, .18, .25), rango(p, .32, .39) * (1 - rango(p, .56, .63)), rango(p, .7, .77)];
    arts.forEach((a, i) => { a.style.opacity = o[i]; a.style.visibility = o[i] > .02 ? 'visible' : 'hidden'; a.style.transform = `translateY(${(1 - o[i]) * 22}px)`; });
    const n = p < .29 ? 0 : p < .67 ? 1 : 2;
    if (n !== paso) { paso = n; puntos.forEach((b, i) => b.setAttribute('aria-current', i === n)); }
  };
  puntos.forEach((b, i) => { b.onclick = () => scrollTo({ top: sec.offsetTop + (sec.offsetHeight - innerHeight) * [.08, .48, .88][i], behavior: mover }); });
  pinta(0);
  cuadro.push(() => {
    const r = sec.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = clamp((68 - r.top) / (r.height - innerHeight + 68)); if (Math.abs(p - ult) > .00005) { ult = p; pinta(p); }
  });
}, 'escena');

safe(function parallax() {
  if (quieto) return; const im = $('#calle');
  cuadro.push(() => { const c = im.parentNode.getBoundingClientRect(); if (c.bottom > 0 && c.top < innerHeight) im.style.transform = `translateY(${-10.7 * rango(c.top, innerHeight, -c.height)}%)`; });
}, 'parallax');

safe(function morrales() {
  const c = $('#carril'), a = $('#ant'), s = $('#sig');
  const va = d => c.scrollBy({ left: d * (c.firstElementChild.offsetWidth + 18), behavior: mover });
  a.onclick = () => va(-1); s.onclick = () => va(1);
  c.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && e.target === c) { e.preventDefault(); va(d); } });
  const estado = () => { a.disabled = c.scrollLeft < 8; s.disabled = c.scrollLeft > c.scrollWidth - c.clientWidth - 8; };
  c.addEventListener('scroll', estado, { passive: true }); addEventListener('resize', estado); estado();
}, 'morrales');

let antes = performance.now();
requestAnimationFrame(function bucle(t) {
  const dt = clamp((t - antes) / 1000, 0, .033); antes = t;
  resortes.forEach(r => r.paso(dt)); cuadro.forEach(f => f()); requestAnimationFrame(bucle);
});

safe(function entradas() {
  const todo = $$('[data-r],[data-n],#med');
  const cuenta = el => {
    if (quieto) return; const n = +el.dataset.n, t0 = performance.now();
    requestAnimationFrame(function f(t) { const p = clamp((t - t0) / 1300); el.textContent = Math.round(n * sale(p)); if (p < 1) requestAnimationFrame(f); });
  };
  const ver = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; e.target.classList.add('in'); if (e.target.dataset.n) cuenta(e.target); ver.unobserve(e.target);
  }), { threshold: .05 });
  todo.forEach(e => ver.observe(e));
  setTimeout(() => todo.forEach(e => e.classList.add('in')), 6000);
  const tapan = new Set(), verFijo = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? tapan.add(e.target) : tapan.delete(e.target)); $('#fija').classList.toggle('on', !tapan.size);
  });
  ['#producto', '#colores', '#morrales', '#asesor', '#cierre'].forEach(s => verFijo.observe($(s)));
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
    [/otro|mas morral|modelo|mini|ejecutivo|catalogo/, 'También tenemos morrales ejecutivos y mini. Los ves en la sección «Más morrales», cada uno con su botón de WhatsApp.'],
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
