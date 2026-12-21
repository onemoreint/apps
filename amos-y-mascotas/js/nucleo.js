/* Núcleo compartido: utilidades, iconos, hojas y avisos */
const AYM = {};
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmtISO = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Bogota', year:'numeric', month:'2-digit', day:'2-digit'});
  const hoy = () => fmtISO.format(new Date());
  const aFecha = iso => new Date(iso + 'T12:00:00Z');
  const mas = (iso, d) => { const f = aFecha(iso); f.setUTCDate(f.getUTCDate() + d); return f.toISOString().slice(0,10); };
  const dias = iso => Math.round((aFecha(iso) - aFecha(hoy())) / 864e5);
  const larga = iso => new Intl.DateTimeFormat('es-CO', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'}).format(aFecha(iso)).replace(/\./g,'').replace(/ de /g,' ');
  const conAnio = iso => new Intl.DateTimeFormat('es-CO', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}).format(aFecha(iso)).replace(/\./g,'').replace(/ de /g,' ');
  const hora = h => { const [a,b] = h.split(':').map(Number); return `${a%12||12}:${String(b).padStart(2,'0')} ${a<12?'a. m.':'p. m.'}`; };
  const horaDe = ts => new Intl.DateTimeFormat('es-CO', {hour:'numeric', minute:'2-digit', timeZone:'America/Bogota'}).format(new Date(ts));
  const pesos = n => '$' + Number(n||0).toLocaleString('es-CO');
  const mayus = t => t[0].toUpperCase() + t.slice(1);
  const relativo = iso => { const d = dias(iso);
    if (d === 0) return 'Hoy'; if (d === 1) return 'Mañana'; if (d === -1) return 'Venció ayer';
    if (d < 0) return `Venció hace ${-d} días`; if (d < 45) return `En ${d} días`; return `En ${Math.round(d/30)} meses`; };
  const edad = nac => { if (!nac) return ''; const m = Math.max(0, Math.floor(-dias(nac)/30.44)); return m < 12 ? `${m} ${m===1?'mes':'meses'}` : `${Math.floor(m/12)} ${m<24?'año':'años'}`; };
  const telCO = t => { const d = String(t||'').replace(/\D/g,''); return d.length === 10 ? '57'+d : d; };
  const wa = (tel, texto) => `https://wa.me/${telCO(tel)}?text=${encodeURIComponent(texto)}`;

  const P = {
    inicio:'<path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10"/>',
    carne:'<path d="M5 3.5h14v17H5zM9 8h6M9 12h6M9 16h3"/>',
    cita:'<path d="M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4"/>',
    pedido:'<path d="M5 8h14l-1.2 12H6.200zM9 8a3 3 0 0 1 6 0"/>',
    chat:'<path d="M4 5h16v11.500H11L6.500 20v-3.500H4z"/>',
    campana:'<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4"/>',
    clientes:'<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5.500a3.300 3.300 0 0 1 0 6.200M18 14.500c2 .8 3.200 2.600 3.500 5.500"/>',
    ajustes:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    enviar:'<path d="M4 12 20 4l-5 16-3.500-6.500z"/>', cerrar:'<path d="M6 6l12 12M18 6 6 18"/>',
    mas:'<path d="M12 5v14M5 12h14"/>', atras:'<path d="M15 5l-7 7 7 7"/>', tel:'<path d="M6 3.500h3.500l1.500 5-2 1.500a11 11 0 0 0 5 5l1.500-2 5 1.500V18a2.500 2.500 0 0 1-2.500 2.500C10 20.500 3.500 14 3.500 6A2.500 2.500 0 0 1 6 3.500z"/>',
    ok:'<path d="M5 12.500l4.500 4.500L19 7"/>', enlace:'<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>'
  };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${P[n]||''}</svg>`;
  const huella = '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="9" ry="7.500"/><ellipse cx="7.500" cy="19" rx="3.600" ry="5" transform="rotate(-25 7.500 19)"/><ellipse cx="15" cy="10.500" rx="3.800" ry="5.500" transform="rotate(-6 15 10.500)"/><ellipse cx="25" cy="10.500" rx="3.800" ry="5.500" transform="rotate(6 25 10.500)"/><ellipse cx="32.500" cy="19" rx="3.600" ry="5" transform="rotate(25 32.500 19)"/></svg>';
  /* Caritas propias por especie; el tono de pelo sale del nombre */
  const cara = m => { const tonos = [['#D9924E','#9C5B27'],['#8B8794','#57525F'],['#EFD9B4','#C49A62'],['#6B4632','#3F271B'],['#F0EDE8','#B9AFA3']];
    const [a,b] = tonos[[...String(m.nombre)].reduce((s,c)=>s+c.charCodeAt(0),0) % tonos.length];
    const ojos = '<circle cx="24" cy="33" r="2.600" fill="#22142F"/><circle cx="40" cy="33" r="2.600" fill="#22142F"/>';
    if (m.especie === 'Gato') return `<svg class="cara" viewBox="0 0 64 64" aria-hidden="true"><path d="M12 30 14 9l13 9h10l13-9 2 21c0 14-8 23-20 23S12 44 12 30z" fill="${a}"/><path d="M17 15l7 5-6 5zM47 15l-7 5 6 5z" fill="${b}"/>${ojos}<path d="M29.500 39h5L32 42z" fill="#B0247F"/><path d="M32 42c-1 3-4 3-5 1.500M32 42c1 3 4 3 5 1.500M20 40l-10-2M20 43l-9 2M44 40l10-2M44 43l9 2" fill="none" stroke="#22142F" stroke-width="1.300" stroke-linecap="round"/></svg>`;
    if (m.especie === 'Perro') return `<svg class="cara" viewBox="0 0 64 64" aria-hidden="true"><path d="M15 27c0-11 7-17 17-17s17 6 17 17v8c0 12-7 19-17 19s-17-7-17-19z" fill="${a}"/><path d="M19 14C9 12 5 22 7 34c1 6 7 7 9 1 1-5 2-13 6-19zM45 14c10-2 14 8 12 20-1 6-7 7-9 1-1-5-2-13-6-19z" fill="${b}"/>${ojos}<ellipse cx="32" cy="43" rx="9.500" ry="7.500" fill="#fff" opacity=".75"/><ellipse cx="32" cy="39.500" rx="3.800" ry="2.700" fill="#22142F"/><path d="M32 42v3c-1 2-4 2-5 .5M32 45c1 2 4 2 5 .5" fill="none" stroke="#22142F" stroke-width="1.400" stroke-linecap="round"/></svg>`;
    return `<svg class="cara" viewBox="0 0 40 40" aria-hidden="true"><g fill="${b}">${huella.replace(/<\/?svg[^>]*>/g,'')}</g></svg>`; };

  const TIPOS = { vacuna:{n:'Vacuna', d:365}, desparasitacion:{n:'Desparasitación', d:90}, antipulgas:{n:'Antipulgas', d:30}, control:{n:'Control', d:15}, medicamento:{n:'Medicamento', d:1}, peluqueria:{n:'Peluquería', d:30}, consulta:{n:'Consulta', d:0} };
  const PASOS = { Peluquería:['Recibido','En el baño','Secado y corte','Listo para recoger'], otro:['Recibido','En atención','En observación','Listo para recoger'] };
  const pasosDe = s => PASOS[s?.grupo] || PASOS.otro;
  const ESTADO = { solicitada:'Por confirmar', confirmada:'Confirmada', en_clinica:'En la clínica', terminada:'Terminada', cancelada:'Cancelada' };
  const PEDIDO = ['recibido','preparando','en_camino','entregado'];
  const PEDIDO_N = { recibido:'Recibido', preparando:'Preparando', en_camino:'En camino', entregado:'Entregado', cancelado:'Cancelado' };
  const rastro = (pasos, i) => `<ol class="rastro">${pasos.map((p,k)=>`<li class="${k<i?'hecho':k===i?'actual':''}" ${k===i?'aria-current="step"':''}><span class="pisada">${huella}</span><span>${esc(p)}</span></li>`).join('')}</ol>`;

  /* Hoja inferior con formulario. enviar(datos) puede lanzar Error para mostrarlo */
  function hoja(root, {titulo, html, boton, enviar, alAbrir}) {
    const previo = document.activeElement, el = document.createElement('div'); el.className = 'velo';
    el.innerHTML = `<form class="hoja" role="dialog" aria-modal="true" aria-label="${esc(titulo)}" novalidate><header><h2>${esc(titulo)}</h2><button type="button" class="redondo" data-cerrar aria-label="Cerrar">${ico('cerrar')}</button></header><div class="cuerpo">${html}</div><p class="error" role="alert" hidden></p>${boton?`<button class="btn lleno">${esc(boton)}</button>`:''}</form>`;
    const cerrar = () => { el.remove(); previo?.focus?.(); };
    const f = el.querySelector('form'), err = el.querySelector('.error');
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-cerrar]')) cerrar(); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
    f.addEventListener('submit', async e => { e.preventDefault(); if (!enviar) return; err.hidden = true;
      const falta = [...f.querySelectorAll('[required]')].find(x => !x.checkValidity());
      if (falta) { err.textContent = falta.dataset.falta || 'Falta: ' + (falta.closest('label')?.querySelector('span')?.textContent || 'un dato'); err.hidden = false; falta.focus(); return; }
      const b = f.querySelector('.btn.lleno'); b && (b.disabled = true);
      try { if (await enviar(Object.fromEntries(new FormData(f)), f) !== false) cerrar(); }
      catch (x) { err.textContent = x.message; err.hidden = false; }
      finally { b && (b.disabled = false); } });
    root.append(el); alAbrir?.(f, cerrar); (f.querySelector('input:not([type=hidden]),select,textarea') || f.querySelector('button')).focus({preventScroll:true});
    return cerrar;
  }
  function aviso(root, texto) {
    let z = root.querySelector(':scope > .avisos'); if (!z) { z = document.createElement('div'); z.className = 'avisos'; z.setAttribute('role','status'); root.append(z); }
    z.replaceChildren(); const p = document.createElement('p'); p.textContent = texto; z.append(p); setTimeout(() => p.remove(), 5200);
  }
  const varios = (root, l) => { if (l.length) aviso(root, l[0] + (l.length > 1 ? ` y ${l.length-1} ${l.length===2?'novedad':'novedades'} más` : '')); };
  const campo = (n, rot, attrs='', val='') => `<label class="campo"><span>${rot}</span><input name="${n}" value="${esc(val)}" ${attrs}></label>`;
  const lista = (n, rot, ops, val, attrs='') => `<label class="campo"><span>${rot}</span><select name="${n}" ${attrs}>${ops.map(o => { const [v,t] = Array.isArray(o)?o:[o,o]; return `<option value="${esc(v)}" ${v===val?'selected':''}>${esc(t)}</option>`; }).join('')}</select></label>`;
  const copiar = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } };
  const burbujas = (ms, yo) => ms.length ? ms.map(m => `<div class="msj ${m.de===yo?'mio':''}"><p>${esc(m.texto)}</p><time>${larga(fmtISO.format(new Date(m.creado)))} · ${horaDe(m.creado)}${m.de===yo&&m.leido?' · Visto':''}</time></div>`).join('') : '';
  const pendientes = rs => rs.filter(r => r.proxima && !r.hecho).sort((a,b) => a.proxima < b.proxima ? -1 : 1);

  Object.assign(AYM, {mayus,varios,esc,hoy,mas,dias,larga,conAnio,hora,horaDe,pesos,relativo,edad,wa,ico,huella,cara,TIPOS,pasosDe,ESTADO,PEDIDO,PEDIDO_N,rastro,hoja,aviso,campo,lista,copiar,burbujas,pendientes,
    NEGOCIO:{nombre:'Amos y mascotas', wa:'3146114390', fijo:'6046102643', fijoTxt:'604 610 26 43', waTxt:'314 611 43 90', dir:'Carrera 62 # 82 Sur-19, La Estrella'}});
})();
