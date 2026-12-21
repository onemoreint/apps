/* App del cliente (dueño de la mascota) */
AYM.montarCliente = function (root, api) {
  const A = AYM, {esc, ico} = A;
  let d = null, tab = 'inicio', sel = null, carrito = {};
  root.classList.add('app','cliente');
  root.innerHTML = `<header class="tope"><div><strong class="marca"><b>Amos y</b> <i>mascotas</i></strong><small>veterinaria</small></div><a class="btn suave chico" href="tel:+57${A.NEGOCIO.wa}">${ico('tel')}Urgencia</a></header>
    <main tabindex="-1"></main>
    <form class="redactar" hidden><label class="oculto" for="mc">Mensaje</label><input id="mc" name="texto" maxlength="1000" autocomplete="off" placeholder="Escribe a la veterinaria"><button class="redondo fuerte" aria-label="Enviar">${ico('enviar')}</button></form>
    <nav class="barra" aria-label="Secciones">${[['inicio','Inicio'],['carne','Carné'],['cita','Citas'],['pedido','Domicilios'],['chat','Chat']].map(([k,n])=>`<button data-tab="${k}">${ico(k)}<span>${n}</span></button>`).join('')}</nav>`;
  const main = root.querySelector('main'), red = root.querySelector('.redactar');
  const M = id => d.mascotas.find(m => m.id === id) || {}, S = id => d.servicios.find(s => s.id === id) || {};
  const actual = () => M(sel);

  const chips = () => `<div class="chips" role="group" aria-label="Tus mascotas">${d.mascotas.map(m=>`<button data-mascota="${m.id}" aria-pressed="${m.id===sel}">${A.cara(m)}<span>${esc(m.nombre)}</span></button>`).join('')}<button data-accion="nueva-mascota" class="sumar" aria-label="Agregar mascota">${ico('mas')}</button></div>`;
  const filaRec = r => { const n = A.dias(r.proxima); return `<li class="rec ${n<0?'vencido':n<=7?'cerca':''}"><div><strong>${esc(r.titulo)}</strong><span>${esc(M(r.mascota_id).nombre)}, ${A.conAnio(r.proxima)}</span></div><em>${A.relativo(r.proxima)}</em><div class="acc"><button class="btn chico" data-pedir="${r.id}">Pedir cita</button><button class="btn suave chico" data-cal="${r.id}">Al calendario</button></div></li>`; };
  const tarjCita = c => { const s = S(c.servicio_id); return `<li class="cita ${c.estado}"><div class="cuando"><b>${A.larga(c.fecha)}</b><span>${A.hora(c.hora)}</span></div><div><strong>${esc(s.nombre)}</strong><span>${esc(M(c.mascota_id).nombre)}${c.domicilio?', a domicilio':''}</span><em class="sello">${A.ESTADO[c.estado]}</em></div>${['solicitada','confirmada'].includes(c.estado)?`<button class="btn texto chico" data-cancelar="${c.id}">Cancelar</button>`:''}</li>`; };

  const V = {
    inicio() {
      const viva = d.citas.filter(c => c.estado === 'en_clinica'), rec = A.pendientes(d.registros), prox = d.citas.filter(c => ['solicitada','confirmada'].includes(c.estado) && A.dias(c.fecha) >= 0).sort((a,b)=>(a.fecha+a.hora<b.fecha+b.hora?-1:1));
      const ped = d.pedidos.find(p => !['entregado','cancelado'].includes(p.estado));
      return `<h1>Hola, ${esc(d.cliente.nombre.split(' ')[0])}</h1>
      ${viva.map(c => { const ps = A.pasosDe(S(c.servicio_id)); return `<section class="vivo"><div class="quien">${A.cara(M(c.mascota_id))}<div><h2>${esc(M(c.mascota_id).nombre)} está con nosotros</h2><p>${esc(S(c.servicio_id).nombre)}. Esta pantalla se actualiza sola.</p></div></div>${A.rastro(ps, c.paso)}</section>`; }).join('')}
      ${ped?`<section class="tarjeta"><h2>Tu domicilio va así</h2>${A.rastro(A.PEDIDO.map(x=>A.PEDIDO_N[x]), A.PEDIDO.indexOf(ped.estado))}</section>`:''}
      <section><h2>Lo que viene</h2>${rec.length?`<ul class="lista">${rec.slice(0,4).map(filaRec).join('')}</ul>`:'<p class="vacio">No hay cuidados pendientes. Cuando la veterinaria programe el próximo, aparece aquí.</p>'}</section>
      <section><h2>Próxima cita</h2>${prox.length?`<ul class="lista">${tarjCita(prox[0])}</ul>`:'<p class="vacio">No tienes citas programadas.</p>'}<button class="btn lleno" data-accion="cita">Pedir una cita</button></section>
      <p class="pie">${esc(A.NEGOCIO.dir)}<br>Todos los días, 8:00 a. m. a 8:00 p. m. Fijo ${A.NEGOCIO.fijoTxt}</p>`; },
    carne() { const m = actual(); if (!m.id) return chips()+'<p class="vacio">Agrega tu primera mascota para abrir su carné.</p>';
      const rs = d.registros.filter(r => r.mascota_id === m.id), pen = A.pendientes(rs), al = m.alergias;
      return `${chips()}<section class="carne"><div class="foto">${A.cara(m)}</div><div><h1>${esc(m.nombre)}</h1><p>${esc([m.especie, m.raza].filter(Boolean).join(', '))}</p><dl><div><dt>Edad</dt><dd>${A.edad(m.nacimiento)||'Sin dato'}</dd></div><div><dt>Peso</dt><dd>${m.peso?String(m.peso).replace('.',',')+' kg':'Sin dato'}</dd></div><div><dt>Sexo</dt><dd>${esc(m.sexo||'Sin dato')}</dd></div></dl></div></section>
      ${al?`<p class="alerta"><strong>Alergias:</strong> ${esc(al)}</p>`:''}
      <section><h2>Pendientes de ${esc(m.nombre)}</h2>${pen.length?`<ul class="lista">${pen.map(filaRec).join('')}</ul>`:'<p class="vacio">Está al día.</p>'}</section>
      <section><h2>Historial</h2>${rs.length?`<ol class="historia">${[...rs].sort((a,b)=>a.fecha<b.fecha?1:-1).map(r=>`<li><time>${A.conAnio(r.fecha)}</time><div><strong>${esc(r.titulo)}</strong><span class="tipo">${A.TIPOS[r.tipo]?.n||''}</span>${r.detalle?`<p>${esc(r.detalle)}</p>`:''}</div></li>`).join('')}</ol>`:'<p class="vacio">Aquí queda cada vacuna, consulta y baño que registre la veterinaria.</p>'}</section>`; },
    cita() { const act = d.citas.filter(c => !['terminada','cancelada'].includes(c.estado)).sort((a,b)=>(a.fecha+a.hora<b.fecha+b.hora?-1:1)), pas = d.citas.filter(c => ['terminada','cancelada'].includes(c.estado)).sort((a,b)=>a.fecha<b.fecha?1:-1);
      return `<h1>Tus citas</h1><button class="btn lleno" data-accion="cita">Pedir una cita</button>${act.length?`<ul class="lista">${act.map(tarjCita).join('')}</ul>`:'<p class="vacio">No tienes citas programadas.</p>'}${pas.length?`<h2>Anteriores</h2><ul class="lista tenue">${pas.map(tarjCita).join('')}</ul>`:''}`; },
    pedido() { const n = Object.values(carrito).reduce((a,b)=>a+b,0), tot = d.productos.reduce((a,p)=>a+(carrito[p.id]||0)*p.precio,0);
      return `<h1>Domicilios</h1><p class="sub">Pide lo que necesites y síguelo hasta tu puerta.</p>${d.pedidos.filter(p=>!['entregado','cancelado'].includes(p.estado)).map(p=>`<section class="tarjeta"><h2>Pedido de ${A.pesos(p.total)}</h2><p>${p.items.map(i=>`${i.cant} × ${esc(i.nombre)}`).join(', ')}</p>${A.rastro(A.PEDIDO.map(x=>A.PEDIDO_N[x]), A.PEDIDO.indexOf(p.estado))}</section>`).join('')}
      <ul class="lista">${d.productos.map(p=>`<li class="prod"><div><strong>${esc(p.nombre)}</strong><span>${esc(p.detalle||'')}</span><b>${A.pesos(p.precio)}</b></div><div class="cant">${carrito[p.id]?`<button class="redondo" data-menos="${p.id}" aria-label="Quitar uno de ${esc(p.nombre)}">−</button><output>${carrito[p.id]}</output>`:''}<button class="redondo fuerte" data-mas="${p.id}" aria-label="Agregar ${esc(p.nombre)}">${ico('mas')}</button></div></li>`).join('')}</ul>${n?`<button class="btn lleno flota" data-accion="pedir">Pedir ${n} ${n===1?'producto':'productos'}, ${A.pesos(tot)}</button>`:''}`; },
    chat() { return `<h1>Chat con la veterinaria</h1><div class="hilo">${A.burbujas(d.mensajes,'cliente')||'<p class="vacio">Escribe tu duda y te responden por aquí. Si es una urgencia, llama.</p>'}</div>`; }
  };
  function pintar(arriba) {
    if (!d) return; if (!M(sel).id) sel = d.mascotas[0]?.id;
    const y = main.scrollTop; main.innerHTML = V[tab](); red.hidden = tab !== 'chat';
    main.scrollTop = tab === 'chat' ? 1e9 : arriba ? 0 : y;
    const sin = d.mensajes.filter(m => m.de === 'clinica' && !m.leido).length;
    root.querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === tab; on ? b.setAttribute('aria-current','page') : b.removeAttribute('aria-current'); b.classList.toggle('punto', b.dataset.tab === 'chat' && sin > 0 && !on); });
    if (tab === 'chat' && sin && root.offsetParent !== null) api.llamar('p_leido', {}).catch(()=>{});
  }
  function novedades(a, b) { const o = [];
    b.citas.forEach(c => { const v = a.citas.find(x => x.id === c.id), n = M(c.mascota_id).nombre; if (!v) return;
      if (v.estado !== c.estado && c.estado === 'confirmada') o.push(`Cita de ${n} confirmada`);
      if (v.estado !== c.estado && c.estado === 'terminada') o.push(`Terminó la atención de ${n}`);
      if (c.estado === 'en_clinica' && (v.estado !== c.estado || v.paso !== c.paso)) o.push(`${n}: ${A.pasosDe(S(c.servicio_id))[c.paso].toLowerCase()}`); });
    b.pedidos.forEach(p => { const v = a.pedidos.find(x => x.id === p.id); if (v && v.estado !== p.estado) o.push(`Tu domicilio: ${A.PEDIDO_N[p.estado].toLowerCase()}`); });
    b.registros.forEach(r => { if (!a.registros.some(x => x.id === r.id)) o.push(`Nuevo en el carné de ${M(r.mascota_id).nombre}: ${r.titulo}`); });
    b.mensajes.forEach(m => { if (m.de === 'clinica' && tab !== 'chat' && !a.mensajes.some(x => x.id === m.id)) o.push('La veterinaria te escribió'); });
    return o; }
  async function traer() { const antes = d; const nuevo = await api.llamar('p_ver', {}); d = nuevo; pintar(!antes);
    if (antes) { const l = novedades(antes, d); A.varios(root, l); l.forEach(t => { if (window.Notification?.permission === 'granted' && document.hidden) try { new Notification(A.NEGOCIO.nombre, {body:t}); } catch {} }); } }
  const haz = async (fn, args, ok) => { try { await api.llamar(fn, args); ok && A.aviso(root, ok); } catch (e) { A.aviso(root, e.message); } };

  function pedirCita(pre = {}) {
    if (!d.mascotas.length) return nuevaMascota();
    const min = A.hoy(), grupos = [...new Set(d.servicios.map(s=>s.grupo))];
    A.hoja(root, {titulo:'Pedir una cita', boton:'Enviar solicitud', html:
      A.lista('mascota_id','Mascota', d.mascotas.map(m=>[m.id,m.nombre]), pre.mascota_id||sel) +
      `<label class="campo"><span>Servicio</span><select name="servicio_id">${grupos.map(g=>`<optgroup label="${esc(g)}">${d.servicios.filter(s=>s.grupo===g).map(s=>`<option value="${s.id}" ${s.id===pre.servicio_id?'selected':''}>${esc(s.nombre)}, desde ${A.pesos(s.precio)}</option>`).join('')}</optgroup>`).join('')}</select></label>` +
      A.campo('fecha','Día',`type="date" required min="${min}" max="${A.mas(min,60)}"`, pre.fecha && pre.fecha > min ? pre.fecha : A.mas(min,1)) +
      `<fieldset class="campo"><legend>Hora</legend><div class="horas"></div></fieldset>
       <label class="marca-si"><input type="checkbox" name="domicilio"><span>Atención a domicilio</span></label>` +
      A.campo('direccion','Dirección (solo si es a domicilio)','maxlength="200" autocomplete="street-address"', d.cliente.direccion) + A.campo('nota','¿Algo que debamos saber?','maxlength="300"', pre.nota),
      alAbrir(f) { const z = f.querySelector('.horas'), pon = () => { const F = f.fecha.value, ahora = new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit'}).format(new Date()); let h='';
          for (let t = d.config.abre*60; t < d.config.cierra*60; t += 30) { const H = String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0'); const oc = d.ocupados.find(o=>o.fecha===F&&o.hora===H)?.n||0; const no = oc >= d.config.cupos || (F===A.hoy() && H <= ahora); if (!no) h += `<label><input type="radio" name="hora" value="${H}" required data-falta="Elige una hora"><span>${A.hora(H)}</span></label>`; }
          z.innerHTML = h || '<p class="vacio">Ese día ya no tiene horas libres. Prueba con otro.</p>'; }; f.fecha.addEventListener('change', pon); pon(); },
      async enviar(x) { if (!x.hora) throw Error('Elige otro día: ese no tiene horas libres'); if (x.domicilio && !x.direccion.trim()) throw Error('Falta la dirección para ir a tu casa');
        await api.llamar('p_cita', {mascota:x.mascota_id, servicio:x.servicio_id, fecha:x.fecha, hora:x.hora, domicilio:!!x.domicilio, direccion:x.direccion, nota:x.nota}); tab = 'cita'; pintar(true); A.aviso(root,'Solicitud enviada. Te avisamos al confirmarla'); } });
  }
  function nuevaMascota() { A.hoja(root, {titulo:'Agregar mascota', boton:'Guardar mascota', html: A.campo('nombre','Nombre','required maxlength="40"') + A.lista('especie','Especie',['Perro','Gato','Ave','Conejo','Otra']) + A.campo('raza','Raza','maxlength="40"') + A.lista('sexo','Sexo',['Hembra','Macho']) + A.campo('nacimiento','Nacimiento (aproximado)',`type="date" max="${A.hoy()}"`) + A.campo('alergias','Alergias conocidas','maxlength="200"'),
    async enviar(x) { await api.llamar('p_mascota', {datos:x}); A.aviso(root, `${x.nombre} ya tiene su carné`); } }); }
  function calendario(r) { const n = M(r.mascota_id).nombre, t = `${r.titulo} de ${n}`, a = r.proxima.replace(/-/g,''), b = A.mas(r.proxima,1).replace(/-/g,'');
    const g = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(t)}&dates=${a}/${b}&details=${encodeURIComponent('Amos y mascotas. Citas por WhatsApp: '+A.NEGOCIO.waTxt)}&location=${encodeURIComponent(A.NEGOCIO.dir)}`;
    const l = s => s.replace(/([,;\\])/g,'\\$1'), ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Amos y mascotas//ES','BEGIN:VEVENT',`UID:${r.id}@amosymascotas`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART;VALUE=DATE:${a}`,`DTEND;VALUE=DATE:${b}`,`SUMMARY:${l(t)}`,`LOCATION:${l(A.NEGOCIO.dir)}`,'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${l(t)}`,'TRIGGER:-P2D','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
    A.hoja(root, {titulo:'Guardar en tu calendario', html:`<p>${esc(t)}, ${A.conAnio(r.proxima)}.</p><a class="btn lleno" target="_blank" rel="noopener" href="${esc(g)}">Google Calendar</a><a class="btn suave lleno" download="recordatorio.ics" href="${URL.createObjectURL(new Blob([ics],{type:'text/calendar'}))}">iPhone y otros calendarios</a>`}); }

  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !d || b.closest('.velo')) return; const x = b.dataset;
    if (x.tab) { tab = x.tab; pintar(true); } else if (x.mascota) { sel = x.mascota; pintar(); }
    else if (x.accion === 'cita') pedirCita(); else if (x.accion === 'nueva-mascota') nuevaMascota();
    else if (x.pedir) { const r = d.registros.find(r=>r.id===x.pedir), n = A.TIPOS[r.tipo]?.n.slice(0,6).toLowerCase(); pedirCita({mascota_id:r.mascota_id, fecha:r.proxima, nota:r.titulo, servicio_id:d.servicios.find(s=>(s.nombre+s.grupo).toLowerCase().includes(n))?.id}); }
    else if (x.cal) calendario(d.registros.find(r=>r.id===x.cal));
    else if (x.cancelar) A.hoja(root, {titulo:'Cancelar la cita', boton:'Sí, cancelar la cita', html:'<p>La veterinaria verá la cancelación de inmediato y la hora queda libre.</p>', enviar:() => api.llamar('p_cancelar',{cita:x.cancelar}).then(()=>A.aviso(root,'Cita cancelada'))});
    else if (x.mas) { carrito[x.mas] = Math.min(20,(carrito[x.mas]||0)+1); pintar(); } else if (x.menos) { if (!--carrito[x.menos]) delete carrito[x.menos]; pintar(); }
    else if (x.accion === 'pedir') A.hoja(root, {titulo:'Confirmar domicilio', boton:'Enviar pedido', html:`<p>${d.productos.filter(p=>carrito[p.id]).map(p=>`${carrito[p.id]} × ${esc(p.nombre)}`).join('<br>')}</p>`+A.campo('direccion','Dirección de entrega','required maxlength="200" autocomplete="street-address"', d.cliente.direccion)+'<p class="sub">La veterinaria confirma el valor del envío y el pago por el chat.</p>', async enviar(f) { await api.llamar('p_pedido',{items:Object.entries(carrito).map(([id,cant])=>({id,cant})), direccion:f.direccion}); carrito = {}; pintar(true); A.aviso(root,'Pedido enviado'); }});
  });
  red.addEventListener('submit', async e => { e.preventDefault(); const t = red.texto.value.trim(); if (!t) return; red.texto.value = ''; try { await api.llamar('p_mensaje',{texto:t}); } catch (x) { red.texto.value = t; A.aviso(root, x.message); } });
  api.suscribir(() => traer().catch(()=>{}));
  return {listo: traer(), pintar, sinLeer: () => d ? d.mensajes.filter(m=>m.de==='clinica'&&!m.leido).length : 0};
};
