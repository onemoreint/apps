(function(){
const {$, $$, esc, uid, num, money, fmt, pct, bindNum, store, toast, confirmar, dialog, tabs, I, csv, negocio, imprimirDoc, today, fechaCorta, fechaLarga, whatsapp, editarNegocio} = MA;

const UN = {g:{t:'m', f:1, n:'g'}, kg:{t:'m', f:1000, n:'kg'}, lb:{t:'m', f:453.592, n:'lb'}, oz:{t:'m', f:28.3495, n:'oz'},
            ml:{t:'v', f:1, n:'ml'}, L:{t:'v', f:1000, n:'L'}, und:{t:'u', f:1, n:'und'}, porc:{t:'p', f:1, n:'porciones'}};
const UNC = Object.keys(UN).filter(u => u !== 'porc'); // unidades de compra
const undDef = u => ({m:'g', v:'ml', u:'und', p:'porc'})[UN[u].t];
const compat = u => Object.keys(UN).filter(k => UN[k].t === UN[u].t);
const cur = () => negocio().moneda || 'COP';
const m$ = v => money(v, cur());

let S = store.get('estado', null);
if (!S){
  const I_ = (n, cat, und, cant, precio, merma) => ({id:uid(), n, cat, und, cant, precio, merma});
  const ins = [I_('Carne molida de res','Carnes','kg',1,32000,5), I_('Pan brioche','Panadería','und',6,9000,0), I_('Queso cheddar tajado','Lácteos','g',400,14500,0),
    I_('Tomate','Verduras','kg',1,4800,12), I_('Lechuga crespa','Verduras','und',1,3500,25), I_('Cebolla morada','Verduras','kg',1,4200,10),
    I_('Papa para freír','Verduras','kg',1,3600,18), I_('Aceite vegetal','Abarrotes','L',3,27000,0), I_('Salsas de la casa','Abarrotes','ml',1000,12000,0),
    I_('Harina de maíz precocida','Abarrotes','kg',1,4200,0), I_('Queso costeño','Lácteos','kg',1,24000,0), I_('Mantequilla','Lácteos','g',250,6800,0),
    I_('Limón Tahití','Frutas','kg',1,3800,45), I_('Azúcar','Abarrotes','kg',1,4500,0), I_('Vaso desechable con tapa','Empaques','und',50,17500,0)];
  const f = n => ins.find(x => x.n === n).id;
  S = {ins, cfg:{fc:32, ind:5, imp:8, red:100}, sel:null, rec:[
    {id:uid(), n:'Hamburguesa clásica con papas', cat:'Hamburguesas', porc:4, precio:26000, ventas:420, prep:'Formar carnes de 150 g, sellar 3 minutos por lado. Tostar el pan, armar con queso, tomate, lechuga y cebolla. Papas en bastón fritas a 175 °C.',
      items:[{iid:f('Carne molida de res'), cant:600, und:'g'},{iid:f('Pan brioche'), cant:4, und:'und'},{iid:f('Queso cheddar tajado'), cant:120, und:'g'},{iid:f('Tomate'), cant:200, und:'g'},
             {iid:f('Lechuga crespa'), cant:0.5, und:'und'},{iid:f('Cebolla morada'), cant:100, und:'g'},{iid:f('Papa para freír'), cant:800, und:'g'},{iid:f('Aceite vegetal'), cant:150, und:'ml'},{iid:f('Salsas de la casa'), cant:120, und:'ml'}]},
    {id:uid(), n:'Arepa de queso', cat:'Arepas', porc:10, precio:7000, ventas:900, prep:'Amasar la harina con agua tibia y sal, rellenar con queso, asar en plancha con mantequilla.',
      items:[{iid:f('Harina de maíz precocida'), cant:1, und:'kg'},{iid:f('Queso costeño'), cant:600, und:'g'},{iid:f('Mantequilla'), cant:100, und:'g'}]},
    {id:uid(), n:'Limonada natural 16 oz', cat:'Bebidas', porc:8, precio:6500, ventas:650, prep:'Exprimir los limones, licuar con agua, hielo y azúcar. Servir en vaso de 16 oz.',
      items:[{iid:f('Limón Tahití'), cant:1, und:'kg'},{iid:f('Azúcar'), cant:400, und:'g'},{iid:f('Vaso desechable con tapa'), cant:8, und:'und'}]}
  ]};
  S.sel = S.rec[0].id;
  // ejemplo: salsa como preparación base, tiempos de trabajo y gastos del mes
  const salsa = {id:uid(), n:'Salsa de la casa', cat:'Preparaciones', base:true, porc:1, rund:'L', precio:0, ventas:0, min:15, prep:'Mezclar las salsas con cebolla finamente picada y azúcar. Refrigerar.',
    items:[{iid:f('Salsas de la casa'), cant:900, und:'ml'},{iid:f('Cebolla morada'), cant:100, und:'g'},{iid:f('Azúcar'), cant:20, und:'g'}]};
  S.rec.push(salsa);
  S.rec[0].min = 35; S.rec[1].min = 40; S.rec[2].min = 15;
  S.rec[0].items = S.rec[0].items.map(it => it.iid === f('Salsas de la casa') ? {rid:salsa.id, cant:120, und:'ml'} : it);
  S.gastos = [{id:uid(), n:'Nómina de cocina', t:'mo', v:5200000},{id:uid(), n:'Gas, energía y agua', t:'serv', v:1100000},{id:uid(), n:'Arriendo', t:'fijo', v:1800000},{id:uid(), n:'Internet y aplicaciones', t:'fijo', v:160000}];
  S.cfg.horas = 360;
}
// Datos guardados con versiones anteriores: se completan sin cambiar ningún resultado.
S.cfg = Object.assign({metodo:'fc', mg:40, horas:0, dias:26}, S.cfg);
S.gastos = S.gastos || []; S.cots = S.cots || []; S.nCot = S.nCot || 0;
const cotVacia = () => ({id:uid(), num:0, fecha:today(), cli:'', tel:'', items:[], desc:0, ant:50, val:15, notas:''});
S.cot = S.cot || cotVacia();
const save = () => store.set('estado', S);
const ins = id => S.ins.find(x => x.id === id);
const rec = () => S.rec.find(r => r.id === S.sel) || S.rec[0];

/* ---------- Motor ---------- */
const costoBase = i => { const u = UN[i.und] || UN.und; const base = (+i.cant||0) * u.f; return base > 0 ? (+i.precio||0) / base / (1 - Math.min(95, +i.merma||0) / 100) : 0; }; // por g, ml o und utilizable
const recBy = id => S.rec.find(x => x.id === id);
const rund = r => r.base && UN[r.rund] ? r.rund : 'porc';
const rinde = r => r.base ? (+r.porc > 0 ? +r.porc : 1) : Math.max(1, +r.porc || 1);
const sumaG = t => S.gastos.reduce((a,g) => a + (!t || g.t === t ? +g.v || 0 : 0), 0);
const tarifa = () => S.cfg.horas > 0 ? (sumaG('mo') + sumaG('serv')) / S.cfg.horas : 0; // mano de obra y servicios por hora de cocina
/* Ingredientes, minutos y mano de obra de una receta, entrando en sus preparaciones base. */
function nucleo(r, vistos = []){
  const o = {ing:0, min:+r.min || 0}; if (vistos.includes(r.id)) return {ing:0, min:0};
  r.items.forEach(it => { const p = parte(it, vistos.concat(r.id)); o.ing += p.ing; o.min += p.min; });
  return o;
}
function parte(it, vistos = []){
  if (it.rid){ const s = recBy(it.rid); if (!s) return {ing:0, min:0}; const us = UN[rund(s)], u = UN[it.und]; if (!u || u.t !== us.t) return {ing:0, min:0};
    const k = (+it.cant || 0) * u.f / (rinde(s) * us.f), n = nucleo(s, vistos); return {ing:n.ing * k, min:n.min * k}; }
  const i = ins(it.iid); if (!i) return {ing:0, min:0}; const u = UN[it.und] || UN[i.und]; if (u.t !== UN[i.und].t) return {ing:0, min:0};
  return {ing:(+it.cant || 0) * u.f * costoBase(i), min:0};
}
const costoItem = it => parte(it).ing;
const contiene = (r, id, v = []) => r.id === id || (!v.includes(r.id) && r.items.some(it => it.rid && recBy(it.rid) && contiene(recBy(it.rid), id, v.concat(r.id))));
const usosRec = id => S.rec.filter(r => r.items.some(it => it.rid === id));
const ceilTo = (v, s) => s > 0 ? Math.ceil(Math.round(v / s * 1e6) / 1e6) * s : v;
function calc(r){
  const c = S.cfg, N = nucleo(r), ing = N.ing, ind = ing * (+c.ind||0) / 100, total = ing + ind, mo = N.min / 60 * tarifa(), full = total + mo;
  const porc = rinde(r), cp = total / porc, cpFull = full / porc, mg = Math.min(95, r.mg > 0 ? +r.mg : +c.mg || 0);
  const sinImp = c.metodo === 'mg' ? cpFull / (1 - mg / 100) : c.fc > 0 ? cp / (c.fc / 100) : 0, sug = ceilTo(sinImp * (1 + (+c.imp||0) / 100), +c.red||0);
  const precioNeto = r.precio > 0 ? r.precio / (1 + (+c.imp||0) / 100) : 0;
  const fcAct = precioNeto > 0 ? cp / precioNeto * 100 : null, margen = precioNeto > 0 ? precioNeto - cp : null, util = precioNeto > 0 ? precioNeto - cpFull : null;
  return {ing, ind, total, mo, min:N.min, full, porc, cp, cpFull, mg, sinImp, sug, precioNeto, fcAct, margen, util};
}
const platos = () => S.rec.filter(r => !r.base);

/* ---------- Aros: indicadores circulares ----------
   Se llenan con un resorte (rigidez 280, amortiguación 22) desde el valor anterior; el halo gira por CSS. */
const aroPrev = {}, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches; let aroN = 0;
/* o: {k, v (porcentaje o null), meta, tono:'ok'|'mid'|'bad'|'', titulo, estado, nota, grande} */
function aro(o){
  const r = 42, id = 'aro' + (++aroN), v = o.v === null ? 0 : o.v, a = (o.meta || 0) / 100 * 2 * Math.PI - Math.PI / 2, p = q => (50 + q * Math.cos(a)).toFixed(2) + ' ' + (50 + q * Math.sin(a)).toFixed(2);
  return `<figure class="aro ${o.grande?'grande':''} ${o.tono||''} ${o.v===null?'vacio':''}" role="img" aria-label="${esc(o.titulo)}: ${o.v===null?'sin datos':pct(v,0)}. ${esc(o.estado||'')}">
    <div class="aro-disco"><i class="aro-halo" aria-hidden="true"></i><svg viewBox="0 0 100 100" aria-hidden="true">
      ${o.grande?`<defs><mask id="${id}"><circle class="aro-arc" cx="50" cy="50" r="47.4" pathLength="100" stroke="#fff" stroke-width="4" data-aro="${o.k}" data-v="${v}"/></mask></defs>
      <circle class="aro-tic" cx="50" cy="50" r="47.4" pathLength="240"/><circle class="aro-tic on" cx="50" cy="50" r="47.4" pathLength="240" mask="url(#${id})"/>`:''}
      <circle class="aro-riel" cx="50" cy="50" r="${o.grande?40:r}"/><circle class="aro-arc trazo" cx="50" cy="50" r="${o.grande?40:r}" pathLength="100" data-aro="${o.k}" data-v="${v}"/>
      ${o.meta>0&&o.meta<100?`<path class="aro-meta" d="M${p(35.5)}L${p(48.5)}"/>`:''}</svg>
      <div class="aro-num"><b data-aro-n="${o.k}" data-v="${v}">${o.v===null?'--':pct(v,0)}</b>${o.grande?`<span>${esc(o.nota||'')}</span>`:''}</div></div>
    <figcaption><strong>${esc(o.titulo)}</strong>${o.estado?`<span class="pill ${o.tono||''}">${esc(o.estado)}</span>`:''}${!o.grande&&o.nota?`<small>${esc(o.nota)}</small>`:''}</figcaption></figure>`;
}
function pintarAro(k, x, root){
  const f = Math.max(0, Math.min(100, x));
  root.querySelectorAll(`[data-aro="${k}"]`).forEach(c => { c.style.strokeDasharray = f + ' 200'; c.style.opacity = f < 0.4 ? 0 : 1; });
}
function moverAros(root){
  root.querySelectorAll('.trazo[data-aro]').forEach(c => { const k = c.dataset.aro, fin = +c.dataset.v, n = root.querySelector(`[data-aro-n="${k}"]`), vacio = c.closest('.vacio');
    let x = aroPrev[k] === undefined ? 0 : aroPrev[k], vel = 0, t0 = 0; const poner = () => { pintarAro(k, x, root); if (!vacio) n.textContent = pct(x, 0); aroPrev[k] = x; };
    if (quieto() || document.hidden || Math.abs(x - fin) < 0.05){ x = fin; poner(); return; }
    poner(); const paso = t => { if (!c.isConnected) return; let dt = t0 ? Math.min(0.05, (t - t0) / 1000) : 0.016; t0 = t;
      while (dt > 0){ const h = Math.min(dt, 0.004); vel += (280 * (fin - x) - 22 * vel) * h * 0.35; x += vel * h * 0.6; dt -= h; }
      if (Math.abs(fin - x) < 0.05 && Math.abs(vel) < 0.5){ x = fin; poner(); return; } poner(); requestAnimationFrame(paso); };
    requestAnimationFrame(paso); });
}
const tonoFc = v => v === null ? '' : v <= S.cfg.fc ? 'ok' : v <= S.cfg.fc + 3 ? 'mid' : 'bad';
const estFc = v => ({ok:'En objetivo', mid:'Al límite', bad:'Alto'})[tonoFc(v)] || 'Falta el precio';

/* ---------- Recetas ---------- */
$('#btn-nueva').innerHTML = I.plus + 'Nueva receta'; $('#add-item').innerHTML = I.plus + 'Agregar ingrediente'; $('#btn-ficha').innerHTML = I.print + 'Imprimir ficha técnica';
$('#btn-nueva').onclick = () => { const r = {id:uid(), n:'Nueva receta', cat:'', porc:1, precio:0, ventas:0, prep:'', items:[]}; S.rec.push(r); S.sel = r.id; save(); renderRec(); $('#r-n').select(); };
$('#btn-dup').onclick = () => { const r = JSON.parse(JSON.stringify(rec())); r.id = uid(); r.n += ' (copia)'; S.rec.push(r); S.sel = r.id; save(); renderRec(); toast('Receta duplicada'); };
$('#btn-del').onclick = async () => { const r = rec(); if (!r) return; if (!(await confirmar(usosRec(r.id).length ? `«${r.n}» se usa en ${usosRec(r.id).length} recetas; se quitará de ellas.` : '¿Eliminar la receta «'+r.n+'»?'))) return; S.rec = S.rec.filter(x => x !== r); S.rec.forEach(x => x.items = x.items.filter(it => it.rid !== r.id)); S.sel = S.rec[0] && S.rec[0].id; save(); renderRec(); };
$('#sel-rec').onchange = e => { S.sel = e.target.value; save(); renderRec(); };
$('#r-n').oninput = e => { rec().n = e.target.value; save(); renderSel(); renderTicket(); };
$('#r-cat').oninput = e => { rec().cat = e.target.value; save(); };
$('#r-rund').innerHTML = ['kg','g','L','ml','und','porc'].map(u => `<option value="${u}">${UN[u].n}</option>`).join('');
function cambiarRinde(r, u){ const t0 = UN[rund(r)].t; r.rund = u; if (UN[u].t !== t0) S.rec.forEach(x => x.items.forEach(it => { if (it.rid === r.id) it.und = undDef(u); })); }
$('#r-rund').onchange = e => { const r = rec(); if (!r) return; const usa = usosRec(r.id).length && UN[e.target.value].t !== UN[rund(r)].t; cambiarRinde(r, e.target.value); save(); renderRec(); if (usa) toast('Revisa las cantidades en las recetas que usan esta base.'); };
$('#r-base').onchange = e => { const r = rec(); if (!r) return; if (!e.target.checked && usosRec(r.id).length){ e.target.checked = true; toast('Otras recetas usan esta preparación. Quítala de ellas primero.', true); return; }
  r.base = e.target.checked; if (r.base && !r.rund) r.rund = 'kg'; save(); renderRec(); };
$('#r-prep').oninput = e => { rec().prep = e.target.value; save(); };
let bRec = {};
function bindR(sel, k, d){ const el = $(sel); if (!bRec[sel]){ bRec[sel] = 1; if (k !== 'porc') el.dataset.blank0 = ''; bindNum(el, rec()[k], v => { rec()[k] = v; save(); renderItems(); }, d); } el.value = rec()[k] ? fmt(rec()[k], d) : ''; }
function renderSel(){ const o = r => `<option value="${r.id}" ${r.id===S.sel?'selected':''}>${esc(r.n||'Sin nombre')}</option>`, B = S.rec.filter(r => r.base);
  $('#sel-rec').innerHTML = platos().map(o).join('') + (B.length ? `<optgroup label="Preparaciones base">${B.map(o).join('')}</optgroup>` : ''); }
function renderRec(){
  renderSel(); const r = rec();
  const has = !!r; ['#btn-dup','#btn-del','#btn-ficha'].forEach(s => $(s).disabled = !has);
  $('#mini').hidden = !r; if (!r){ $('#items').innerHTML = ''; $('#ticket').innerHTML = `<div class="empty" style="border:0"><strong>Sin recetas</strong>Crea la primera con «Nueva receta».</div>`; return; }
  S.sel = r.id; $('#r-n').value = r.n; $('#r-cat').value = r.cat||''; $('#r-prep').value = r.prep||'';
  $('#dl-cat').innerHTML = [...new Set(S.rec.map(x => x.cat).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('');
  bindR('#r-porc', 'porc', 3); bindR('#r-precio', 'precio', 2); bindR('#r-min', 'min', 1); bindR('#r-mg', 'mg', 1);
  $('#r-base').checked = !!r.base; $('#r-rund').hidden = !r.base; $('#r-porc-l').hidden = !!r.base; $('#r-rund').value = rund(r);
  $('#f-precio').hidden = !!r.base; $('#f-mg').hidden = !!r.base || S.cfg.metodo !== 'mg'; $('#r-mg').placeholder = fmt(S.cfg.mg);
  $('#r-min-h').textContent = tarifa() > 0 ? `Para toda la receta. Cada hora cuesta ${m$(tarifa())}.` : 'Para que cuente, registra tu nómina en «Gastos y equilibrio».';
  renderItems();
}
function renderItems(){
  const r = rec(); if (!r) return; const C = calc(r);
  const opts = sel => [...S.ins].sort((a,b) => a.n.localeCompare(b.n)).map(i => `<option value="${i.id}" ${i.id===sel?'selected':''}>${esc(i.n)}</option>`).join('');
  const bases = S.rec.filter(x => x.base && !contiene(x, r.id));
  const optB = sel => bases.length ? `<optgroup label="Preparaciones base">${bases.map(x => `<option value="r:${x.id}" ${x.id===sel?'selected':''}>${esc(x.n)}</option>`).join('')}</optgroup>` : '';
  $('#items').innerHTML = r.items.length ? r.items.map((it,k) => { const s = it.rid && recBy(it.rid), i = s ? {und:rund(s)} : ins(it.iid), v = costoItem(it);
    return `<tr data-k="${k}"><td><select class="input" data-f="iid" aria-label="Insumo">${i?'':'<option value="">Elige un insumo</option>'}${opts(it.iid)}${optB(it.rid)}</select></td>
      <td><input class="input num" data-f="cant" inputmode="decimal" aria-label="Cantidad"></td>
      <td><select class="input" data-f="und" aria-label="Unidad">${(i?compat(i.und):Object.keys(UN)).map(u => `<option value="${u}" ${u===it.und?'selected':''}>${UN[u].n}</option>`).join('')}</select></td>
      <td class="r" style="white-space:nowrap">${m$(v)}</td><td class="r muted small">${C.ing?pct(v/C.ing*100,0):''}</td>
      <td><button class="btn ghost sm icon" data-del aria-label="Quitar ingrediente">${I.trash}</button></td></tr>`; }).join('')
    : `<tr><td colspan="6"><div class="empty" style="border:0"><strong>Sin ingredientes</strong>Agrega los insumos que lleva la receta.</div></td></tr>`;
  $$('#items tr[data-k]').forEach(tr => { const it = r.items[+tr.dataset.k];
    tr.querySelector('[data-f=iid]').onchange = e => { const v = e.target.value; if (v.startsWith('r:')){ it.rid = v.slice(2); delete it.iid; } else { it.iid = v; delete it.rid; } const u = it.rid ? rund(recBy(it.rid)) : ins(it.iid) && ins(it.iid).und; if (u && !compat(u).includes(it.und)) it.und = undDef(u); save(); renderItems(); };
    bindNum(tr.querySelector('[data-f=cant]'), it.cant, v => { it.cant = v; save(); upd(); }, 3);
    tr.querySelector('[data-f=und]').onchange = e => { it.und = e.target.value; save(); renderItems(); };
    tr.querySelector('[data-del]').onclick = () => { r.items.splice(+tr.dataset.k, 1); save(); renderItems(); };
    const upd = () => { const v = costoItem(it), C2 = calc(r); tr.children[3].textContent = m$(v); $$('#items tr[data-k]').forEach(t2 => { const i2 = r.items[+t2.dataset.k]; t2.children[4].textContent = C2.ing ? pct(costoItem(i2)/C2.ing*100,0) : ''; }); renderTicket(); }; });
  renderTicket();
}
$('#add-item').onclick = () => { const r = rec(); if (!r) return; const i = S.ins[0]; r.items.push({iid:i?i.id:'', cant:0, und:i?(UN[i.und].t==='u'?'und':UN[i.und].t==='v'?'ml':'g'):'g'}); save(); renderItems(); const rows = $$('#items tr[data-k]'); rows[rows.length-1].querySelector('select').focus(); };
$('#add-ins').onclick = () => editarIns(null, nuevo => { const r = rec(); if (r){ r.items.push({iid:nuevo.id, cant:0, und:UN[nuevo.und].t==='u'?'und':UN[nuevo.und].t==='v'?'ml':'g'}); save(); renderItems(); } });
/* En celular, el resultado acompaña abajo mientras se editan los ingredientes. */
function mini(a, al, b, bl){ $('#mini').innerHTML = `<div><span>${al}</span><b>${a}</b></div><div><span>${bl}</span><b>${b}</b></div>`; }
function renderTicket(){
  const r = rec(); if (!r) return; const C = calc(r), c = S.cfg, u = UN[rund(r)];
  const lineas = `<div class="ticket-line"><span>Ingredientes</span><b>${m$(C.ing)}</b></div>
      <div class="ticket-line"><span>Indirectos (${fmt(c.ind)}%)</span><b>${m$(C.ind)}</b></div>
      ${C.min>0?`<div class="ticket-line"><span>Mano de obra y servicios (${fmt(C.min,1)} min)</span><b>${m$(C.mo)}</b></div>`:''}`;
  if (r.base){ const us = usosRec(r.id);
    $('#ticket').innerHTML = `<div class="ticket-top"><h3>${esc(r.n||'Preparación')}</h3><span>Rinde ${fmt(C.porc,3)} ${u.n}</span></div>
      <div class="ticket-hero"><span>Costo por ${rund(r)==='porc'?'porción':u.n}</span><strong>${m$(C.cpFull)}</strong><small>Costo total: ${m$(C.full)}</small></div>
      <div class="ticket-lines">${lineas}<div class="ticket-line total"><span>Se usa en</span><b>${us.length} ${us.length===1?'receta':'recetas'}</b></div></div>${us.length?`<p class="small muted" style="margin-top:8px">${us.map(x => esc(x.n)).join(', ')}</p>`:''}`; mini(m$(C.cpFull), 'Costo por ' + (rund(r)==='porc'?'porción':u.n), m$(C.full), 'Costo total'); return; }
  const bajo = r.precio > 0 && r.precio < C.sug;
  $('#ticket').innerHTML = `<div class="ticket-top"><h3>${esc(r.n||'Receta')}</h3><span>${fmt(C.porc)} porciones</span></div>
    <div class="ticket-hero"><span>Costo por porción</span><strong>${m$(C.cpFull)}</strong><small>Costo total de la receta: ${m$(C.full)}</small></div>
    ${r.precio>0?`<div class="aros dos">${aro({k:'rfc', v:C.fcAct, meta:c.fc, tono:tonoFc(C.fcAct), titulo:'Costo de alimentos', estado:estFc(C.fcAct), nota:'Objetivo ' + fmt(c.fc) + '%'})}
      ${(u => aro({k:'rut', v:u, meta:c.metodo==='mg'?C.mg:0, tono:u <= 0 ? 'bad' : c.metodo==='mg' && u < C.mg - 0.5 ? 'mid' : 'ok', titulo:'Te queda', estado:u <= 0 ? 'Pierdes' : c.metodo==='mg' && u < C.mg - 0.5 ? 'Bajo tu meta' : 'Ganas', nota:m$(C.util) + ' por porción'}))(C.util / C.precioNeto * 100)}</div>`:''}
    <div class="ticket-lines">${lineas}
      <div class="ticket-line total"><span>Precio sugerido${c.imp?' con impuesto':''}</span><b>${m$(C.sug)}</b></div>
      <div class="ticket-line"><span>${c.metodo==='mg'?`Para ganar el ${fmt(C.mg)}%`:`Para un costo de alimentos del ${fmt(c.fc)}%`}</span><b class="muted">${m$(C.sinImp)} sin impuesto</b></div>
      ${r.precio>0?`<div class="ticket-line total"><span>Tu precio actual</span><b>${m$(r.precio)}</b></div>
      <div class="ticket-line"><span>Costo de alimentos real</span><b class="${C.fcAct>c.fc+3?'neg':C.fcAct<=c.fc?'pos':'warn'}">${pct(C.fcAct)}</b></div>
      <div class="ticket-line"><span>Ganancia bruta por porción</span><b class="${C.margen<0?'neg':''}">${m$(C.margen)}</b></div>
      ${C.mo>0?`<div class="ticket-line"><span>Después de mano de obra y servicios</span><b class="${C.util<0?'neg':'pos'}">${m$(C.util)} (${pct(C.util/C.precioNeto*100,0)})</b></div>`:''}`:''}
    </div>${bajo?`<p class="small neg" style="margin-top:10px">Tu precio está ${m$(C.sug - r.precio)} por debajo del sugerido.</p>`:''}
    ${C.sug>0&&C.sug!==r.precio?`<button class="btn sm no-print" id="usar-sug" type="button" style="margin-top:12px">Usar ${m$(C.sug)} como precio</button>`:''}`;
  moverAros($('#ticket')); mini(m$(C.cpFull), 'Costo por porción', m$(C.sug), 'Precio sugerido');
  const b = $('#usar-sug'); if (b) b.onclick = () => { r.precio = calc(r).sug; save(); renderRec(); toast('Precio actualizado'); };
}
$('#btn-ficha').onclick = () => { const r = rec(), C = calc(r);
  imprimirDoc('Ficha técnica', `<h2 style="margin-top:0">${esc(r.n)}</h2><p>${esc(r.cat||'')}${r.cat?'. ':''}Rinde ${fmt(C.porc,3)} ${UN[rund(r)].n}.</p>
    <table><thead><tr><th>Insumo</th><th class="r">Cantidad</th><th class="r">Costo</th></tr></thead><tbody>${r.items.map(it => { const i = ins(it.iid); const s = it.rid && recBy(it.rid); return `<tr><td>${esc(s?s.n+' (preparación)':i?i.n:'')}</td><td class="r">${fmt(it.cant,3)} ${UN[it.und]?UN[it.und].n:''}</td><td class="r">${m$(costoItem(it))}</td></tr>`; }).join('')}
    <tr><td>Costos indirectos (${fmt(S.cfg.ind)}%)</td><td></td><td class="r">${m$(C.ind)}</td></tr>${C.min>0?`<tr><td>Mano de obra y servicios</td><td class="r">${fmt(C.min,1)} min</td><td class="r">${m$(C.mo)}</td></tr>`:''}</tbody><tfoot><tr><td>Costo total</td><td></td><td class="r">${m$(C.full)}</td></tr></tfoot></table>
    <div class="kp"><div><span>Costo por ${rund(r)==='porc'?'porción':UN[rund(r)].n}</span><b>${m$(C.cpFull)}</b></div>${r.base?'':`<div><span>Precio sugerido</span><b>${m$(C.sug)}</b></div>`}${!r.base&&r.precio>0?`<div><span>Precio actual</span><b>${m$(r.precio)}</b></div><div><span>Costo de alimentos</span><b>${pct(C.fcAct)}</b></div>`:''}</div>
    ${r.prep?`<h2>Preparación</h2><p>${esc(r.prep).replace(/\n/g,'<br>')}</p>`:''}`, 'Costeo de receta'); };

/* ---------- Insumos ---------- */
$('#btn-ins').innerHTML = I.plus + 'Nuevo insumo';
$('#btn-ins').onclick = () => editarIns();
$('#q-ins').addEventListener('input', renderIns);
const usos = id => S.rec.filter(r => r.items.some(it => it.iid === id)).length;
function renderIns(){
  const q = $('#q-ins').value.trim().toLowerCase();
  const L = [...S.ins].filter(i => !q || (i.n+' '+(i.cat||'')).toLowerCase().includes(q)).sort((a,b) => (a.cat||'').localeCompare(b.cat||'') || a.n.localeCompare(b.n));
  if (!S.ins.length){ $('#insumos').innerHTML = `<div class="empty"><strong>Sin insumos</strong>Registra lo que compras: carne, verduras, empaques.</div>`; return; }
  $('#insumos').innerHTML = `<div class="table-wrap"><table class="t"><thead><tr><th>Insumo</th><th class="r">Compra</th><th class="r">Precio</th><th class="r">Merma</th><th class="r">Costo utilizable</th><th class="r">Recetas</th><th></th></tr></thead><tbody>
    ${L.map(i => { const u = UN[i.und], cb = costoBase(i), lbl = u.t === 'm' ? m$(cb*1000)+' por kg' : u.t === 'v' ? m$(cb*1000)+' por L' : m$(cb)+' por und';
      return `<tr><td><b>${esc(i.n)}</b><div class="small muted">${esc(i.cat||'')}</div></td><td class="r">${fmt(i.cant,3)} ${i.und}</td><td class="r">${m$(i.precio)}${i.var&&Math.abs(i.var.p)>=0.5?`<div class="small ${i.var.p>0?'neg':'pos'}" title="Cambio del ${fechaCorta(i.var.f)}">${i.var.p>0?'Subió':'Bajó'} ${pct(Math.abs(i.var.p))}</div>`:''}</td><td class="r">${i.merma?pct(i.merma,0):'<span class="muted">0</span>'}</td>
      <td class="r"><b>${lbl}</b></td><td class="r">${usos(i.id)}</td><td class="r"><button class="btn ghost sm icon" data-ed="${i.id}" aria-label="Editar">${I.edit}</button></td></tr>`; }).join('')}</tbody></table></div>`;
  $$('#insumos [data-ed]').forEach(b => b.onclick = () => editarIns(ins(b.dataset.ed)));
}
function editarIns(i, after){
  const nuevo = !i; i = i || {id:uid(), n:'', cat:'', und:'kg', cant:1, precio:0, merma:0}; const tmp = {cant:i.cant, precio:i.precio, merma:i.merma};
  dialog({title: nuevo?'Nuevo insumo':'Editar insumo', body:`<div class="fields">
    <label class="field" style="grid-column:1/-1"><span>Nombre</span><input class="input" id="i-n" value="${esc(i.n)}" placeholder="Ej: Pechuga de pollo"></label>
    <label class="field"><span>Categoría</span><input class="input" id="i-cat" value="${esc(i.cat||'')}" list="dl-icat"><datalist id="dl-icat">${[...new Set(S.ins.map(x=>x.cat).filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label>
    <label class="field"><span>Se compra por</span><select class="input" id="i-und">${UNC.map(u => `<option ${u===i.und?'selected':''}>${u}</option>`).join('')}</select></label>
    <label class="field"><span>Cantidad comprada</span><input class="input num" id="i-cant" inputmode="decimal"></label>
    <label class="field"><span>Precio pagado</span><input class="input num" id="i-precio" inputmode="decimal"></label>
    <label class="field"><span>Merma o desperdicio</span><div class="input-group"><input class="input num" id="i-merma" inputmode="decimal"><span class="addon">%</span></div><small class="hint">Cáscaras, huesos, grasa, lo que se bota.</small></label>
  </div><p class="small" style="margin-top:12px" id="i-prev"></p>`,
    actions:[
      ...(nuevo?[]:[{label:'Eliminar', cls:'ghost danger', onClick:async ()=>{ const n = usos(i.id); if (!(await confirmar(n?`«${i.n}» se usa en ${n} recetas; se quitará de ellas.`:'¿Eliminar este insumo?'))) return false;
        S.ins = S.ins.filter(x => x !== i); S.rec.forEach(r => r.items = r.items.filter(it => it.iid !== i.id)); save(); renderAll(); }}]),
      {label:'Cancelar', cls:'ghost'},
      {label: nuevo?'Crear insumo':'Guardar cambios', cls:'primary', onClick:(d)=>{ const n = $('#i-n',d).value.trim(); if (!n){ toast('Escribe el nombre.', true); return false; }
        if (!(tmp.cant > 0) || !(tmp.precio >= 0)){ toast('Escribe la cantidad comprada y el precio.', true); return false; }
        const und = $('#i-und',d).value; const antes = costoBase(i), sug0 = nuevo ? {} : Object.fromEntries(platos().map(r => [r.id, calc(r).cpFull])); const cambioTipo = !nuevo && UN[und].t !== UN[i.und].t;
        Object.assign(i, {n, cat:$('#i-cat',d).value.trim(), und, cant:tmp.cant, precio:tmp.precio, merma:Math.min(95, tmp.merma||0)});
        if (cambioTipo) S.rec.forEach(r => r.items.forEach(it => { if (it.iid === i.id) it.und = UN[und].t==='u'?'und':UN[und].t==='v'?'ml':'g'; }));
        if (nuevo) S.ins.push(i);
        const ahora = costoBase(i); if (!nuevo && !cambioTipo && antes > 0 && Math.abs(ahora/antes - 1) > 1e-6) i.var = {p:(ahora/antes - 1) * 100, f:today()};
        save(); renderAll(); toast(nuevo?'Insumo creado':'Insumo actualizado; las recetas se recalcularon'); if (after) after(i);
        if (!nuevo && ahora > antes) avisarSubida(i, platos().filter(r => calc(r).cpFull > sug0[r.id] + 1e-6)); }}],
    onOpen: d => { const prev = () => { const q = Object.assign({}, i, tmp, {und:$('#i-und',d).value}); const u = UN[q.und], cb = costoBase(q);
        $('#i-prev',d).innerHTML = q.cant > 0 ? `Costo utilizable: <b>${u.t==='m'?m$(cb*1000)+' por kg, '+m$(cb)+' por g':u.t==='v'?m$(cb*1000)+' por litro, '+m$(cb)+' por ml':m$(cb)+' por unidad'}</b>` : ''; };
      bindNum($('#i-cant',d), i.cant, v => { tmp.cant = v; prev(); }, 3); bindNum($('#i-precio',d), i.precio, v => { tmp.precio = v; prev(); }); bindNum($('#i-merma',d), i.merma, v => { tmp.merma = v; prev(); });
      $('#i-und',d).onchange = prev; prev(); $('#i-n',d).focus(); }});
}

/* Cuando sube un insumo, muestra los platos que quedaron por debajo del precio sugerido. */
function avisarSubida(i, af){
  const L = af.map(r => ({r, C:calc(r)})).filter(x => x.r.precio > 0 && x.r.precio < x.C.sug); if (!L.length) return;
  dialog({title:`Subió ${i.n}`, body:`<p style="margin-bottom:12px">${L.length===1?'Este plato quedó':'Estos platos quedaron'} por debajo del precio sugerido. Marca los que quieras ajustar.</p>
    <div class="stack" style="gap:4px">${L.map((x,k) => `<label class="check" style="min-height:48px"><input type="checkbox" data-k="${k}"><span><b>${esc(x.r.n)}</b><br>De ${m$(x.r.precio)} a ${m$(x.C.sug)}</span></label>`).join('')}</div>`,
    actions:[{label:'Dejar como están', cls:'ghost'},{label:'Ajustar los marcados', cls:'primary', onClick:d => { const M = $$('[data-k]:checked', d); if (!M.length){ toast('Marca al menos un plato.', true); return false; }
      M.forEach(e => { const x = L[+e.dataset.k]; x.r.precio = x.C.sug; }); save(); renderAll(); toast('Precios ajustados'); }}]});
}

/* ---------- Gastos y punto de equilibrio ---------- */
const TG = {mo:'Mano de obra', serv:'Servicios', fijo:'Otro gasto fijo'};
$('#add-gasto').innerHTML = I.plus + 'Agregar gasto';
$('#add-gasto').onclick = () => { S.gastos.push({id:uid(), n:'', t:'fijo', v:0}); save(); renderGastos(); const f = $$('#gastos input[data-n]'); f[f.length-1].focus(); };
function renderGastos(){
  $('#gastos').innerHTML = S.gastos.length ? S.gastos.map((g,k) => `<tr data-k="${k}"><td><input class="input" data-n aria-label="Concepto" value="${esc(g.n)}" placeholder="Ej: Arriendo"></td>
    <td><select class="input" data-t aria-label="Tipo de gasto">${Object.entries(TG).map(([v,n]) => `<option value="${v}" ${v===g.t?'selected':''}>${n}</option>`).join('')}</select></td>
    <td><input class="input num" data-v inputmode="decimal" aria-label="Valor al mes"></td><td><button class="btn ghost sm icon" data-del aria-label="Quitar gasto">${I.trash}</button></td></tr>`).join('')
    : `<tr><td colspan="4"><div class="empty" style="border:0"><strong>Sin gastos</strong>Agrega nómina, arriendo, servicios y demás pagos del mes.</div></td></tr>`;
  $$('#gastos tr[data-k]').forEach(tr => { const g = S.gastos[+tr.dataset.k], q = s => tr.querySelector(s);
    q('[data-n]').oninput = e => { g.n = e.target.value; save(); renderPE(); }; q('[data-t]').onchange = e => { g.t = e.target.value; save(); renderPE(); };
    q('[data-v]').dataset.blank0 = ''; bindNum(q('[data-v]'), g.v, v => { g.v = v; save(); renderPE(); }); q('[data-del]').onclick = () => { S.gastos.splice(+tr.dataset.k, 1); save(); renderGastos(); }; });
  renderPE();
}
bindNum($('#g-horas'), S.cfg.horas, v => { S.cfg.horas = v; save(); renderPE(); }); bindNum($('#g-dias'), S.cfg.dias, v => { S.cfg.dias = v; save(); renderPE(); }, 0);
/* Los gastos fijos se cubren con la ganancia bruta (precio sin impuesto menos ingredientes e indirectos),
   así la nómina no se cuenta dos veces aunque también se reparta en las recetas. */
function equilibrio(){
  const A = analisis(), F = sumaG(), mb = A.ingresos - A.costo, k = mb > 0 ? F / mb : null, iva = 1 + (+S.cfg.imp||0) / 100;
  const horas = A.L.reduce((a,x) => a + (x.r.precio > 0 ? x.v / x.C.porc * x.C.min / 60 : 0), 0);
  return {A, F, mb, k, neto:k === null ? null : A.ingresos * k, caja:k === null ? null : A.ingresos * k * iva, und:k === null ? null : Math.ceil(A.totV * k - 1e-9), util:mb - F, horas, actual:A.ingresos * iva};
}
function aroPE(E, k){
  const v = E.F > 0 && E.k ? E.actual / E.caja * 100 : null;
  return aro({k, v, grande:true, tono:v === null ? '' : v >= 100 ? 'ok' : v >= 60 ? 'mid' : 'bad', titulo:'Punto de equilibrio', nota:v === null ? 'sin datos' : 'del equilibrio', estado:v === null ? 'Faltan datos' : v >= 100 ? 'Cubres tus gastos' : 'Aún no cubres tus gastos'});
}
/* ---------- Resumen ---------- */
const ir = t => { $(`[data-tab="${t}"]`).click(); window.scrollTo(0,0); };
function renderRes(){
  const E = equilibrio(), A = E.A, fc = A.ingresos ? A.costo / A.ingresos * 100 : null, ut = A.ingresos && E.F > 0 ? E.util / A.ingresos * 100 : null, hr = S.cfg.horas > 0 && E.horas > 0 ? E.horas / S.cfg.horas * 100 : null;
  $('#res-main').innerHTML = aroPE(E, 'res');
  $('#res-sub').textContent = A.ingresos ? `Vendes ${m$(E.actual)} al mes con ${platos().length} platos.${E.caja ? ` Tu equilibrio está en ${m$(E.caja)}.` : ''}` : 'Registra precios y ventas de tus platos para ver los indicadores.';
  $('#res-aros').innerHTML = aro({k:'gfc', v:fc, meta:S.cfg.fc, tono:tonoFc(fc), titulo:'Costo de alimentos', estado:fc === null ? 'Faltan ventas' : estFc(fc), nota:`Objetivo ${fmt(S.cfg.fc)}%`})
    + aro({k:'gut', v:ut, tono:ut === null ? '' : ut > 0 ? 'ok' : 'bad', titulo:'Utilidad', estado:ut === null ? 'Faltan gastos' : ut > 0 ? 'Ganas' : 'Pierdes', nota:ut === null ? 'Después de todos los gastos' : m$(E.util) + ' al mes'})
    + aro({k:'ghr', v:hr, tono:hr === null ? '' : hr > 100 ? 'bad' : hr > 85 ? 'mid' : 'ok', titulo:'Tiempo de cocina', estado:hr === null ? 'Faltan minutos' : hr > 100 ? 'No alcanza' : hr > 85 ? 'Casi lleno' : 'Hay espacio', nota:hr === null ? 'Según los minutos por receta' : `${fmt(E.horas,0)} de ${fmt(S.cfg.horas,0)} horas`});
  moverAros($('[data-panel=res]'));
  const T = [], bajos = A.L.filter(x => x.r.precio > 0 && x.r.precio < x.C.sug).sort((a,b) => (b.C.sug - b.r.precio) * b.v - (a.C.sug - a.r.precio) * a.v), sin = A.L.filter(x => !(x.r.precio > 0));
  A.L.filter(x => x.C.util !== null && x.C.util < 0).forEach(x => T.push(['bad', 'Pierdes', `${x.r.n} te cuesta ${m$(-x.C.util)} más de lo que cobras sin impuesto.`, 'Ver receta', 'rec', x.r.id]));
  bajos.filter(x => !(x.C.util < 0)).slice(0,3).forEach(x => T.push(['mid', 'Precio bajo', `${x.r.n} está en ${m$(x.r.precio)} y el sugerido es ${m$(x.C.sug)}.`, 'Ver receta', 'rec', x.r.id]));
  S.ins.filter(i => i.var && i.var.p >= 5).sort((a,b) => b.var.p - a.var.p).slice(0,2).forEach(i => T.push(['mid', 'Subió', `${i.n} subió ${pct(i.var.p)} el ${fechaCorta(i.var.f)}.`, 'Ver insumos', 'ins']));
  if (hr > 100) T.push(['bad', 'Tiempo', 'Las ventas registradas piden más horas de cocina de las que tienes.', 'Ver gastos', 'gas']);
  A.L.filter(x => x.clase && x.clase[0] === 'Rompecabezas' && !bajos.includes(x)).slice(0,1).forEach(x => T.push(['acc', 'Oportunidad', `${x.r.n} deja buena ganancia pero se vende poco. Promociónalo.`, 'Ver análisis', 'menu']));
  if (!(E.F > 0)) T.push(['', 'Falta', 'Registra tus gastos del mes para conocer tu punto de equilibrio.', 'Agregar gastos', 'gas']);
  if (A.L.length && !A.totV) T.push(['', 'Falta', 'Escribe cuántas unidades vendes al mes de cada plato.', 'Escribir ventas', 'menu']);
  if (sin.length) T.push(['', 'Falta', sin.length === 1 ? `${sin[0].r.n} no tiene precio de venta.` : `${sin.length} platos no tienen precio de venta.`, 'Poner precio', 'rec', sin[0].r.id]);
  $('#res-tips').innerHTML = T.length ? T.map((t,k) => `<div class="tip"><span class="pill ${t[0]}">${t[1]}</span><p>${esc(t[2])}</p><button class="btn sm" type="button" data-k="${k}">${t[3]}</button></div>`).join('') : '<p class="muted">Todo en orden: tus precios cubren el sugerido y no hay alzas recientes.</p>';
  $$('#res-tips [data-k]').forEach(e => e.onclick = () => { const t = T[+e.dataset.k]; if (t[5]){ S.sel = t[5]; save(); } ir(t[4]); });
}
function renderPE(){
  const E = equilibrio(), t = tarifa(), dias = Math.max(1, +S.cfg.dias || 1);
  $('#g-tarifa').innerHTML = t > 0 ? `Cada hora de cocina cuesta <b>${m$(t)}</b> entre mano de obra y servicios.${E.horas > 0 ? ` Tus ventas del mes ocupan <b>${fmt(E.horas,0)}</b> de ${fmt(S.cfg.horas,0)} horas${E.horas > S.cfg.horas ? ': <b class="neg">no alcanza el tiempo</b>, revisa los minutos o el equipo' : ''}.` : ''}` : 'Escribe las horas y al menos un gasto de mano de obra o servicios para repartirlos en las recetas.';
  const mx = Math.max(...S.gastos.map(g => +g.v||0), 1);
  $('#g-bars').innerHTML = E.F > 0 ? [...S.gastos].filter(g => g.v > 0).sort((a,b) => b.v - a.v).map(g => `<div class="bar-row"><span class="lbl">${esc(g.n||TG[g.t])}</span><div class="track"><div class="fill" style="width:${g.v/mx*100}%"></div></div><b>${pct(g.v/E.F*100,0)}</b></div>`).join('') : '<p class="small muted">Aparece cuando registres tus gastos.</p>';
  if (!(E.F > 0) || E.k === null) $('#pe').innerHTML = `<div class="ticket-top"><h3>Punto de equilibrio</h3></div><p class="muted">${!(E.F > 0) ? 'Registra tus gastos fijos del mes.' : E.A.totV > 0 ? 'Con los precios actuales tus platos no dejan ganancia. Revisa los precios antes de calcular el equilibrio.' : 'Falta saber cuánto vendes. Escribe las ventas al mes de cada plato en «Análisis del menú».'}</p>`;
  else {     $('#pe').innerHTML = `<div class="ticket-top"><h3>Punto de equilibrio</h3><span>al mes</span></div>
    <div class="ticket-hero"><span>Debes vender al menos</span><strong>${m$(E.caja)}</strong><small>${S.cfg.imp>0?`Con impuesto incluido. Sin impuesto: ${m$(E.neto)}`:'Para no ganar ni perder'}</small></div>
    <div class="ticket-lines"><div class="ticket-line"><span>Cada día que abres</span><b>${m$(E.caja/dias)}</b></div><div class="ticket-line"><span>Platos al mes, con tu mezcla actual</span><b>${fmt(E.und,0)}</b></div><div class="ticket-line"><span>Platos al día</span><b>${fmt(Math.ceil(E.und/dias),0)}</b></div>
      <div class="ticket-line total"><span>Vendes hoy al mes</span><b>${m$(E.actual)}</b></div>
      <div class="ticket-line"><span>${E.util>=0?'Utilidad estimada':'Te falta para cubrir gastos'}</span><b class="${E.util>=0?'pos':'neg'}">${m$(Math.abs(E.util))}</b></div></div>`; }
  const ar = $('#pe .ticket-hero'); if (ar){ ar.insertAdjacentHTML('beforebegin', `<div class="aro-centro">${aroPE(E, 'pe')}</div>`); moverAros($('#pe')); }
  const L = E.A.L.filter(x => x.r.precio > 0);
  $('#pe-platos').innerHTML = E.F > 0 && L.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Plato</th><th class="r">Ganancia bruta</th><th class="r">Al mes</th><th class="r">Al día</th></tr></thead><tbody>${L.map(x => { const n = x.C.margen > 0 ? Math.ceil(E.F / x.C.margen) : 0;
    return `<tr><td><b>${esc(x.r.n)}</b></td><td class="r ${x.C.margen<=0?'neg':''}">${m$(x.C.margen)}</td><td class="r">${n?fmt(n,0):'Pierde dinero'}</td><td class="r">${n?fmt(Math.ceil(n/dias),0):''}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="small muted">Necesita gastos registrados y platos con precio.</p>';
}

/* ---------- Cotizaciones ---------- */
$('#q-add').innerHTML = I.plus + 'Agregar producto'; $('#q-pdf').innerHTML = I.print + 'Guardar e imprimir PDF'; $('#q-wa').innerHTML = I.wa + 'Enviar por WhatsApp'; $('#q-logo').innerHTML = I.store + 'Logo y datos de mi negocio';
$('#q-logo').onclick = editarNegocio;
const nroCot = q => q.num ? 'COT-' + String(q.num).padStart(4, '0') : 'Sin guardar';
const precioCot = r => r.precio > 0 ? r.precio : calc(r).sug;
function totCot(q){
  const sub = q.items.reduce((a,l) => a + (+l.cant||0) * (+l.precio||0), 0), desc = sub * Math.min(100, +q.desc||0) / 100, total = sub - desc, neto = total / (1 + (+S.cfg.imp||0) / 100);
  const costo = q.items.reduce((a,l) => { const r = recBy(l.rid); return a + (r ? calc(r).cpFull * (+l.cant||0) : 0); }, 0);
  return {sub, desc, total, neto, imp:total - neto, ant:total * Math.min(100, +q.ant||0) / 100, costo, util:neto - costo};
}
[['#q-cli','cli'],['#q-tel','tel'],['#q-notas','notas']].forEach(([s,k]) => $(s).oninput = e => { S.cot[k] = e.target.value; save(); });
$('#q-desc').dataset.blank0 = $('#q-ant').dataset.blank0 = '';
[['#q-desc','desc'],['#q-ant','ant'],['#q-val','val']].forEach(([s,k]) => bindNum($(s), S.cot[k], v => { S.cot[k] = v; save(); ticketCot(); }, 1));
$('#q-add').onclick = () => { const r = platos()[0]; if (!r){ toast('Crea primero una receta.', true); return; } S.cot.items.push({rid:r.id, n:r.n, cant:1, precio:precioCot(r)}); save(); renderCot(); };
$('#q-nueva').onclick = async () => { const q = S.cot; if (!q.num && (q.items.length || q.cli) && !(await confirmar('Esta cotización no se ha guardado y se borrará.', 'Empezar otra'))) return; S.cot = Object.assign(cotVacia(), {notas:q.notas, ant:q.ant, val:q.val}); save(); renderCot(); };
function renderCot(){
  const q = S.cot; $('#q-tit').textContent = q.num ? 'Cotización ' + nroCot(q) : 'Nueva cotización';
  $('#q-cli').value = q.cli; $('#q-tel').value = q.tel; $('#q-notas').value = q.notas; $('#q-desc').value = q.desc ? fmt(q.desc,1) : ''; $('#q-ant').value = q.ant ? fmt(q.ant,1) : ''; $('#q-val').value = fmt(q.val,0);
  $('#q-items').innerHTML = q.items.length ? q.items.map((l,k) => `<tr data-k="${k}"><td><select class="input" data-r aria-label="Producto">${recBy(l.rid)?'':`<option value="" selected>${esc(l.n)}</option>`}${platos().map(r => `<option value="${r.id}" ${r.id===l.rid?'selected':''}>${esc(r.n)}</option>`).join('')}</select></td>
    <td><input class="input num" data-c inputmode="decimal" aria-label="Cantidad"></td><td><input class="input num" data-p inputmode="decimal" aria-label="Precio por unidad"></td><td class="r" data-t style="white-space:nowrap">${m$(l.cant*l.precio)}</td><td><button class="btn ghost sm icon" data-del aria-label="Quitar producto">${I.trash}</button></td></tr>`).join('')
    : `<tr><td colspan="5"><div class="empty" style="border:0"><strong>Sin productos</strong>Agrega los platos que te pidieron.</div></td></tr>`;
  $$('#q-items tr[data-k]').forEach(tr => { const l = q.items[+tr.dataset.k], s = x => tr.querySelector(x), upd = () => { save(); s('[data-t]').textContent = m$(l.cant*l.precio); ticketCot(); };
    s('[data-r]').onchange = e => { const r = recBy(e.target.value); if (!r) return; Object.assign(l, {rid:r.id, n:r.n, precio:precioCot(r)}); save(); renderCot(); };
    bindNum(s('[data-c]'), l.cant, v => { l.cant = v; upd(); }); bindNum(s('[data-p]'), l.precio, v => { l.precio = v; upd(); }); s('[data-del]').onclick = () => { q.items.splice(+tr.dataset.k, 1); save(); renderCot(); }; });
  ticketCot(); listaCot();
}
function ticketCot(){
  const q = S.cot, T = totCot(q);
  $('#q-ticket').innerHTML = `<div class="ticket-top"><h3>${nroCot(q)}</h3><span>${fechaCorta(q.fecha)}</span></div><div class="ticket-hero"><span>Total para el cliente</span><strong>${m$(T.total)}</strong>${S.cfg.imp>0?`<small>Incluye ${m$(T.imp)} de impuesto (${fmt(S.cfg.imp)}%)</small>`:''}</div>
    <div class="ticket-lines">${T.desc>0?`<div class="ticket-line"><span>Descuento</span><b>-${m$(T.desc)}</b></div>`:''}${T.ant>0?`<div class="ticket-line"><span>Anticipo</span><b>${m$(T.ant)}</b></div>`:''}
    <div class="ticket-line total"><span>Tu costo</span><b>${m$(T.costo)}</b></div><div class="ticket-line"><span>Te queda</span><b class="${T.util<0?'neg':'pos'}">${m$(T.util)}${T.neto>0?` (${pct(T.util/T.neto*100,0)})`:''}</b></div></div>
    <p class="small muted" style="margin-top:10px">El costo y la ganancia solo los ves tú.</p>`;
}
function guardarCot(){
  const q = S.cot; if (!q.items.some(l => l.cant > 0)){ toast('Agrega al menos un producto con cantidad.', true); return null; }
  if (!q.num) q.num = ++S.nCot; const c = JSON.parse(JSON.stringify(q)), k = S.cots.findIndex(x => x.id === q.id); if (k < 0) S.cots.unshift(c); else S.cots[k] = c; save(); renderCot(); return q;
}
$('#q-pdf').onclick = () => { const q = guardarCot(); if (!q) return; const T = totCot(q);
  imprimirDoc('Cotización', `<p><b>Cliente:</b> ${esc(q.cli||'Sin nombre')}${q.tel?`<br><b>Teléfono:</b> ${esc(q.tel)}`:''}</p>
    <table><thead><tr><th>Producto</th><th class="r">Cantidad</th><th class="r">Precio unidad</th><th class="r">Total</th></tr></thead><tbody>${q.items.filter(l => l.cant > 0).map(l => `<tr><td>${esc(l.n)}</td><td class="r">${fmt(l.cant)}</td><td class="r">${m$(l.precio)}</td><td class="r">${m$(l.cant*l.precio)}</td></tr>`).join('')}
    ${T.desc>0?`<tr><td colspan="3">Descuento (${fmt(q.desc,1)}%)</td><td class="r">-${m$(T.desc)}</td></tr>`:''}</tbody><tfoot><tr><td colspan="3">Total</td><td class="r">${m$(T.total)}</td></tr></tfoot></table>
    ${S.cfg.imp>0?`<p class="sub">El total incluye ${m$(T.imp)} de impuesto (${fmt(S.cfg.imp)}%).</p>`:''}
    <div class="kp">${T.ant>0?`<div><span>Anticipo (${fmt(q.ant,1)}%)</span><b>${m$(T.ant)}</b></div><div><span>Saldo</span><b>${m$(T.total-T.ant)}</b></div>`:''}${q.val>0?`<div><span>Válida hasta</span><b>${fechaCorta(vence(q))}</b></div>`:''}</div>
    ${q.notas?`<h2>Condiciones</h2><p>${esc(q.notas).replace(/\n/g,'<br>')}</p>`:''}`, nroCot(q) + ' del ' + fechaLarga(q.fecha)); };
function vence(q){ const [y,m,d] = q.fecha.split('-').map(Number), v = new Date(y, m-1, d + Math.round(+q.val||0)), p = n => String(n).padStart(2,'0'); return v.getFullYear()+'-'+p(v.getMonth()+1)+'-'+p(v.getDate()); }
$('#q-wa').onclick = () => { const q = guardarCot(); if (!q) return; const T = totCot(q), n = negocio().nombre;
  whatsapp([`Hola${q.cli?' '+q.cli:''}, esta es tu cotización ${nroCot(q)}${n?' de '+n:''}:`, '', ...q.items.filter(l => l.cant > 0).map(l => `• ${fmt(l.cant)} x ${l.n}: ${m$(l.cant*l.precio)}`), '', ...(T.desc>0?[`Descuento: -${m$(T.desc)}`]:[]), `*Total: ${m$(T.total)}*`, ...(T.ant>0?[`Anticipo: ${m$(T.ant)}`]:[]), ...(q.val>0?[`Válida hasta el ${fechaCorta(vence(q))}`]:[]), ...(q.notas?['', q.notas]:[])].join('\n'), telWa(q.tel)); };
// Celular colombiano escrito sin indicativo: se completa con 57.
function telWa(t){ const n = String(t||'').replace(/\D/g,''); return /^3\d{9}$/.test(n) ? '57' + n : n; }
function listaCot(){
  $('#q-lista').innerHTML = S.cots.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Número</th><th>Cliente</th><th>Fecha</th><th class="r">Total</th><th></th></tr></thead><tbody>${S.cots.map(q => `<tr data-id="${q.id}"><td><b>${nroCot(q)}</b></td><td>${esc(q.cli||'Sin nombre')}</td><td>${fechaCorta(q.fecha)}</td><td class="r">${m$(totCot(q).total)}</td><td class="r" style="white-space:nowrap"><button class="btn ghost sm" data-ab>Abrir</button><button class="btn ghost sm icon" data-del aria-label="Eliminar cotización">${I.trash}</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="small muted">Se guardan al imprimirlas o enviarlas por WhatsApp.</p>';
  $$('#q-lista tr[data-id]').forEach(tr => { const q = S.cots.find(x => x.id === tr.dataset.id);
    tr.querySelector('[data-ab]').onclick = async () => { if (!S.cot.num && S.cot.items.length && !(await confirmar('La cotización que tienes abierta no se ha guardado y se borrará.', 'Abrir ' + nroCot(q)))) return; S.cot = JSON.parse(JSON.stringify(q)); save(); renderCot(); window.scrollTo(0,0); };
    tr.querySelector('[data-del]').onclick = async () => { if (!(await confirmar('¿Eliminar la cotización ' + nroCot(q) + '?'))) return; S.cots = S.cots.filter(x => x !== q); if (S.cot.id === q.id) S.cot = cotVacia(); save(); renderCot(); }; });
}

/* ---------- Análisis del menú ---------- */
$('#btn-csv').innerHTML = I.csv + 'Exportar (CSV)'; $('#btn-print').innerHTML = I.print + 'Imprimir';
function analisis(){
  const L = platos().map(r => ({r, C:calc(r), v:+r.ventas||0}));
  const conP = L.filter(x => x.r.precio > 0), totV = conP.reduce((a,x) => a + x.v, 0);
  const mgProm = totV ? conP.reduce((a,x) => a + x.C.margen * x.v, 0) / totV : 0, umbralPop = conP.length ? 0.7 / conP.length : 0;
  L.forEach(x => { if (!(x.r.precio > 0) || !totV){ x.clase = null; return; } const pop = x.v / totV >= umbralPop, gan = x.C.margen >= mgProm;
    x.clase = pop && gan ? ['Estrella','ok','Mantenlo visible y cuida su calidad.'] : pop ? ['Caballo de batalla','mid','Se vende mucho pero deja poco: sube el precio o baja el costo.'] : gan ? ['Rompecabezas','acc','Deja buena ganancia pero se vende poco: promociónalo.'] : ['Perro','bad','Se vende poco y deja poco: replantéalo o sácalo de la carta.']; });
  return {L, totV, mgProm, ingresos: conP.reduce((a,x) => a + x.C.precioNeto * x.v, 0), costo: conP.reduce((a,x) => a + x.C.cp * x.v, 0)};
}
function renderMenu(){
  const A = analisis();
  $('#menu-kpis').innerHTML = `<div class="kpi"><span>Ventas al mes (sin impuesto)</span><strong>${m$(A.ingresos)}</strong><small>${fmt(A.totV,0)} unidades</small></div>
    <div class="kpi accent"><span>Costo de alimentos del menú</span><strong>${A.ingresos?pct(A.costo/A.ingresos*100):'-'}</strong><small>Objetivo ${fmt(S.cfg.fc)}%</small></div>
    <div class="kpi"><span>Ganancia bruta al mes</span><strong>${m$(A.ingresos - A.costo)}</strong></div><div class="kpi"><span>Ganancia promedio por plato</span><strong>${m$(A.mgProm)}</strong></div>`;
  const B = A.L.filter(x => x.C.margen !== null && x.v > 0).map(x => ({n:x.r.n, g:x.C.margen * x.v})).sort((a,b) => b.g - a.g).slice(0,6), mx = Math.max(...B.map(x => x.g), 1);
  $('#menu-bars').innerHTML = B.length ? B.map(x => `<div class="bar-row"><span class="lbl" title="${esc(x.n)}">${esc(x.n)}</span><div class="track"><div class="fill" style="width:${Math.max(0,x.g)/mx*100}%"></div></div><b class="${x.g<0?'neg':''}">${m$(x.g)}</b></div>`).join('') : '<p class="small muted">Escribe las ventas al mes de tus platos en la tabla de abajo.</p>';
  if (!A.L.length){ $('#menu').innerHTML = `<div class="empty"><strong>Sin recetas</strong>Crea recetas para analizar tu menú.</div>`; return; }
  $('#menu').innerHTML = `<div class="table-wrap"><table class="t t-edit"><thead><tr><th>Plato</th><th class="r">Costo porción</th><th class="r">Precio</th><th class="r">Costo de alimentos</th><th class="r">Ganancia</th><th class="r" style="width:110px">Ventas al mes</th><th>Clasificación</th></tr></thead><tbody>
    ${A.L.map(x => `<tr data-id="${x.r.id}"><td><b>${esc(x.r.n)}</b><div class="small muted">${esc(x.r.cat||'')}</div></td><td class="r">${m$(x.C.cp)}</td><td class="r">${x.r.precio?m$(x.r.precio):'<span class="muted">Sin precio</span>'}</td>
      <td class="r">${x.C.fcAct===null?'':`<span class="pill ${x.C.fcAct>S.cfg.fc+3?'bad':x.C.fcAct<=S.cfg.fc?'ok':'mid'}">${pct(x.C.fcAct)}</span>`}</td><td class="r">${x.C.margen===null?'':m$(x.C.margen)}</td>
      <td><input class="input num" data-v inputmode="numeric" aria-label="Ventas al mes"></td>
      <td>${x.clase?`<span class="pill ${x.clase[1]}">${x.clase[0]}</span>`:'<span class="muted small">Falta precio o ventas</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  $$('#menu tr[data-id]').forEach(tr => { const r = S.rec.find(x => x.id === tr.dataset.id); const inp = tr.querySelector('[data-v]'); inp.dataset.blank0 = '';
    bindNum(inp, r.ventas, v => { r.ventas = v; save(); }, 0); inp.addEventListener('change', renderMenu); });
  $('#menu-leyenda').innerHTML = `<p><b>Estrella:</b> se vende mucho y deja buena ganancia. <b>Caballo de batalla:</b> se vende mucho pero deja poco. <b>Rompecabezas:</b> deja buena ganancia pero se vende poco. <b>Perro:</b> se vende poco y deja poco.</p>
    <p>Popular: vende al menos el 70% del promedio por plato. Buena ganancia: igual o mayor que la ganancia promedio ponderada (${m$(A.mgProm)}).</p>`;
}
$('#btn-print').onclick = () => { const A = analisis();
  imprimirDoc('Análisis del menú', `<table><thead><tr><th>Plato</th><th class="r">Costo</th><th class="r">Precio</th><th class="r">Costo alimentos</th><th class="r">Ganancia</th><th class="r">Ventas</th><th>Clasificación</th><th>Acción sugerida</th></tr></thead><tbody>
    ${A.L.map(x => `<tr><td>${esc(x.r.n)}</td><td class="r">${m$(x.C.cp)}</td><td class="r">${m$(x.r.precio||0)}</td><td class="r">${x.C.fcAct===null?'':pct(x.C.fcAct)}</td><td class="r">${x.C.margen===null?'':m$(x.C.margen)}</td><td class="r">${fmt(x.v,0)}</td><td>${x.clase?x.clase[0]:''}</td><td><small>${x.clase?x.clase[2]:''}</small></td></tr>`).join('')}</tbody></table>`, 'Costo objetivo '+fmt(S.cfg.fc)+'%'); };
$('#btn-csv').onclick = () => { const A = analisis();
  csv('analisis-menu', [['Plato','Categoría','Porciones','Costo receta','Costo porción','Precio sugerido','Precio actual','Costo de alimentos %','Ganancia por porción','Ventas al mes','Clasificación'],
    ...A.L.map(x => [x.r.n, x.r.cat||'', x.C.porc, fmt(x.C.total), fmt(x.C.cp), fmt(x.C.sug), fmt(x.r.precio||0), x.C.fcAct===null?'':fmt(x.C.fcAct,1), x.C.margen===null?'':fmt(x.C.margen), x.v, x.clase?x.clase[0]:''])]); };

/* ---------- Configuración ---------- */
bindNum($('#c-fc'), S.cfg.fc, v => { S.cfg.fc = v; save(); });
bindNum($('#c-mg'), S.cfg.mg, v => { S.cfg.mg = v; save(); });
const verMet = () => { $('#c-met').value = S.cfg.metodo; $('#f-cmg').hidden = S.cfg.metodo !== 'mg'; $('#f-cfc').querySelector('.hint').textContent = S.cfg.metodo === 'mg' ? 'Se usa solo como alerta en el análisis.' : 'Restaurantes suelen trabajar entre 25% y 35%.'; };
$('#c-met').onchange = e => { S.cfg.metodo = e.target.value; save(); verMet(); }; verMet();
bindNum($('#c-ind'), S.cfg.ind, v => { S.cfg.ind = v; save(); });
bindNum($('#c-imp'), S.cfg.imp, v => { S.cfg.imp = v; save(); });
$('#c-red').value = String(S.cfg.red); $('#c-red').onchange = e => { S.cfg.red = +e.target.value; save(); };

function renderAll(){ renderRes(); renderRec(); renderIns(); renderGastos(); renderCot(); renderMenu(); }
tabs(id => { if (id === 'res'){ ['res','gfc','gut','ghr'].forEach(k => delete aroPrev[k]); renderRes(); } if (id === 'rec') renderRec(); if (id === 'ins') renderIns(); if (id === 'gas') renderGastos(); if (id === 'cot') renderCot(); if (id === 'menu') renderMenu(); const T = $(`[data-tab="${id}"]`), N = T.parentNode; N.scrollTo({left:T.offsetLeft - (N.clientWidth - T.offsetWidth) / 2, behavior:quieto() ? 'auto' : 'smooth'}); });
renderAll(); save();
document.addEventListener('ma:negocio', renderAll);
})();
