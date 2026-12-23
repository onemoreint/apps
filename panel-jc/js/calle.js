// La calle: cada cliente es un local. Con todo pago, tiene la luz encendida; si debe, se apaga.
const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const semilla = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const PINTURA = [['#b9523b', '#f3e3c8'], ['#1f7f7a', '#f3e3c8'], ['#c98a1b', '#fff3d6'], ['#7a4467', '#f6dfe6'], ['#3f6f9e', '#e8f0f4'], ['#5f7d3a', '#f1eed3']];

function letrero(nombre) {
  const l = ['']; 
  for (const p of nombre.split(/\s+/)) {
    const i = l.length - 1; const junto = (l[i] + ' ' + p).trim();
    if (junto.length <= 13 || !l[i]) l[i] = junto; else l.push(p);
  }
  if (l.length > 2) { l.length = 2; l[1] = l[1].slice(0, 12) + '…'; }
  const largo = Math.max(...l.map((x) => x.length));
  const t = Math.min(l.length > 1 ? 14 : 18, 122 / (largo * 0.56));
  return l.map((x, i) => `<text x="80" y="${(l.length > 1 ? 122 + i * 15 : 132)}" font-size="${t.toFixed(1)}" text-anchor="middle">${e(x)}</text>`).join('');
}
function vitrina(tipo) {
  const t = String(tipo || '').toLowerCase();
  if (t.includes('barb') || t.includes('pelu')) return '<path d="M30 206l24-24M30 182l24 24"/><circle cx="28" cy="209" r="4"/><circle cx="28" cy="179" r="4"/>';
  if (t.includes('caf')) return '<path d="M28 188h24v10q0 10-12 10t-12-10zM52 191h4q4 0 4 4t-4 5h-4M35 182q-3-4 0-8M44 182q-3-4 0-8"/>';
  if (/rest|comid|asad|arep|pizz|burg/.test(t)) return '<path d="M34 176v34M28 176v9q0 5 6 5t6-5v-9M54 210v-34q-8 5-8 18h8"/>';
  return '<path d="M28 188h28l3 22H25zM34 188v-4q0-8 8-8t8 8v4"/>';
}
export function local(c, estado) {
  const h = semilla(c.id + c.nombre); const [muro, crema] = PINTURA[h % PINTURA.length];
  const alto = [0, 16, 32][(h >>> 4) % 3]; const techo = 40 - alto; const teja = (h >>> 7) % 2;
  const franjas = Array.from({ length: 8 }, (_, i) => `<path d="M${10 + i * 17.5} 146h17.5v16a8.75 8 0 0 1-17.5 0z" fill="${i % 2 ? crema : muro}"/>`).join('');
  const barbero = /barb/i.test(c.tipo || '') ? '<g><rect x="139" y="176" width="8" height="34" rx="4" fill="#f3f3ee"/><path d="M139 184l8-6v6l-8 6zm0 12l8-6v6l-8 6zm0 10l8-5v5l-6 4z" fill="#d4483b"/></g>' : '';
  return `<svg class="local ${estado}" viewBox="0 0 160 236" aria-hidden="true">
    <ellipse class="charco" cx="80" cy="230" rx="78" ry="6"/>
    <rect class="muro" x="8" y="${techo}" width="144" height="${228 - techo}" fill="${muro}"/>
    <rect class="noche" x="8" y="${techo}" width="144" height="${228 - techo}"/>
    ${teja ? `<path d="M0 ${techo + 2}l14-18h132l14 18z" fill="#8d4a34"/><path d="M4 ${techo - 4}h152" stroke="#6d3626" stroke-width="2"/>` : `<rect x="3" y="${techo - 7}" width="154" height="9" fill="${crema}" opacity=".8"/>`}
    ${[30, 94].map((x) => `<g><rect class="luz alta" x="${x}" y="${techo + 16}" width="36" height="42" rx="2"/><path d="M${x + 18} ${techo + 16}v42M${x} ${techo + 34}h36" stroke="#17262a" stroke-width="2"/><path d="M${x - 5} ${techo + 61}h46m-42 0v-13m8 13v-13m8 13v-13m8 13v-13m8 13v-13m8 13v-13m-44 0h46" stroke="#10191c" stroke-width="2.2" fill="none"/></g>`).join('')}
    <g class="letrero"><rect x="13" y="106" width="134" height="36" rx="5"/>${letrero(c.nombre)}</g>
    <rect class="luz" x="18" y="164" width="68" height="52" rx="2"/>
    <g class="icono" transform="translate(9 0)">${vitrina(c.tipo)}</g>
    <rect class="luz puerta" x="98" y="164" width="36" height="64" rx="2"/><path d="M116 164v64" stroke="#17262a" stroke-width="2"/><circle cx="121" cy="199" r="2" fill="#17262a"/>
    <rect x="14" y="216" width="76" height="12" fill="#17262a" opacity=".55"/>
    ${franjas}${barbero}</svg>`;
}
export const lote = () => `<svg class="local lote" viewBox="0 0 160 236" aria-hidden="true">
  <path d="M12 228V70h136v158" /><path d="M12 112h136M12 156h136M56 70v158M104 70v158" class="fino"/>
  <circle cx="80" cy="134" r="25"/><path d="M80 123v22M69 134h22" class="mas"/></svg>`;

// Cerros del Valle de Aburrá con las luces de los barrios y la estrella.
export function cerros() {
  let s = 41; const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const luces = (n, y0, y1) => Array.from({ length: n }, () => { const x = r() * 1600; const y = y0 + r() * (y1 - y0); return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.8 + r() * 1.3).toFixed(1)}" opacity="${(0.35 + r() * 0.6).toFixed(2)}"/>`; }).join('');
  return `<svg class="cerros" viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <g class="capa" data-prof="5"><g fill="#d8efeb">${Array.from({ length: 46 }, () => `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 230).toFixed(0)}" r="${(0.6 + r()).toFixed(1)}" opacity="${(0.2 + r() * 0.5).toFixed(2)}"/>`).join('')}</g>
      <path class="estrella" d="M900 74l7 23 23 7-23 7-7 23-7-23-23-7 23-7z"/></g>
    <g class="capa" data-prof="9"><path d="M-40 330L120 236 250 292 420 168 560 262 700 206 880 300 1040 190 1190 270 1370 150 1500 236 1660 180V600H-40z" fill="#0f3a42"/></g>
    <g class="capa" data-prof="16"><path d="M-40 400Q120 300 290 350T610 322T920 366T1230 300T1660 352V600H-40z" fill="#0b2b32"/><g fill="#ffc861">${luces(150, 372, 520)}</g></g>
    <g class="capa" data-prof="24"><path d="M-40 486Q200 424 430 462T880 446T1290 468T1660 436V600H-40z" fill="#081e24"/><g fill="#ffd98a">${luces(60, 486, 550)}</g></g></svg>`;
}
