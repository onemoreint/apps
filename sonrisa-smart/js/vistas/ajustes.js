// Ajustes: datos de la clínica, equipo, catálogo, plantillas, licencia y copia de seguridad.
import * as db from '../db.js';
import * as estado from '../estado.js';
import { $, esc, uid, dinero, fechaISO, fechaLarga, modal, toast, datosForm, confirmar, reducirImagen, descargar } from '../util.js';
import { clinica as leerClinica, guardarClinica, intentar, VENDEDOR, ir } from '../comun.js';
import { PLANES } from '../licencia.js';

const SECCIONES = { clinica: 'Clínica', equipo: 'Equipo', catalogo: 'Tratamientos', plantillas: 'Plantillas', licencia: 'Licencia', copia: 'Copia de seguridad' };

export async function render(main, { partes }) {
  const sec = SECCIONES[partes[0]] ? partes[0] : 'clinica';
  main.innerHTML = `<div class="cabecera"><h1>Ajustes</h1></div>
    <nav class="pestanas">${Object.entries(SECCIONES).map(([k, v]) => `<a href="#/ajustes/${k}" class="${k === sec ? 'activo' : ''}">${v}</a>`).join('')}</nav>
    <div id="contenido"></div>`;
  const recargar = () => render(main, { partes });
  await { clinica, equipo, catalogo, plantillas, licencia, copia }[sec]($('#contenido'), recargar);
}

/* ---------- Clínica ---------- */
async function clinica(el) {
  const c = await leerClinica();
  el.innerHTML = `<form class="tarjeta" id="f-cli">
    <div class="logo-zona">${c.logo ? `<img src="${c.logo}" alt="Logo">` : '<div class="logo-vacio">Sin logo</div>'}
      <label class="btn sec">Subir logo<input type="file" accept="image/*" id="logo" hidden></label>
      ${c.logo ? '<button type="button" class="btn sec" id="quitar-logo">Quitar</button>' : ''}</div>
    <div class="grid2">
      <label>Nombre del consultorio<input name="nombre" required maxlength="60" value="${esc(c.nombre || '')}"></label>
      <label>NIT o cédula<input name="nit" maxlength="30" value="${esc(c.nit || '')}"></label>
      <label>Dirección<input name="direccion" maxlength="100" value="${esc(c.direccion || '')}"></label>
      <label>Ciudad<input name="ciudad" maxlength="40" value="${esc(c.ciudad || '')}"></label>
      <label>Teléfono / WhatsApp<input name="telefono" maxlength="30" value="${esc(c.telefono || '')}"></label>
      <label>Validez de los presupuestos (días)<input type="number" name="validez" min="1" max="365" value="${c.validez || 30}"></label>
    </div>
    <p class="muted">Estos datos y el logo salen en presupuestos, recetas, consentimientos y en los mensajes de WhatsApp.</p>
    <button class="btn">Guardar</button></form>`;
  const f = $('#f-cli', el);
  f.onsubmit = async e => {
    e.preventDefault();
    const d = datosForm(f);
    await guardarClinica({ ...(await leerClinica()), ...d, validez: Number(d.validez) || 30 });
    toast('Datos guardados');
  };
  $('#logo', el).onchange = async e => {
    const a = e.target.files[0]; if (!a) return;
    await guardarClinica({ ...(await leerClinica()), logo: await reducirImagen(a) });
    clinica(el);
  };
  const q = $('#quitar-logo', el);
  if (q) q.onclick = async () => { const x = await leerClinica(); delete x.logo; await guardarClinica(x); clinica(el); };
}

/* ---------- Equipo: profesionales y consultorios (con límites del plan) ---------- */
const COLORES = ['#0E9F8E', '#2563EB', '#9333EA', '#DB2777', '#EA580C', '#CA8A04', '#16A34A', '#475569'];

async function equipo(el, recargar) {
  const [profs, cons] = await Promise.all([db.todos('profesionales'), db.todos('consultorios')]);
  const activos = profs.filter(p => !p.inactivo);
  const e = estado.get();
  const lim = e.plan ? `Plan ${e.plan.nombre}: hasta ${e.plan.profesionales} profesional(es) y ${e.plan.consultorios} consultorio(s).` : 'Activa una licencia para agregar tu equipo.';
  el.innerHTML = `<p class="muted">${esc(lim)}</p>
  <div class="grid2">
    <div class="tarjeta"><div class="fila entre"><h2>Profesionales <small class="muted">${activos.length}</small></h2><button class="btn chico" id="nuevo-prof">+ Agregar</button></div>
      ${profs.length ? `<ul class="lista simple">${profs.map(p => `<li class="fila entre"><span><i class="bolita" style="background:${esc(p.color)}"></i><b>${esc(p.nombre)}</b> <span class="muted">${esc(p.especialidad || '')}${p.registro ? ' · Reg. ' + esc(p.registro) : ''}${p.inactivo ? ' · inactivo' : ''}</span></span>
        <button class="btn sec chico" data-prof="${p.id}">Editar</button></li>`).join('')}</ul>` : '<p class="muted">Agrega a los odontólogos que atienden: cada uno tiene su color en la agenda.</p>'}</div>
    <div class="tarjeta"><div class="fila entre"><h2>Consultorios <small class="muted">${cons.length}</small></h2><button class="btn chico" id="nuevo-cons">+ Agregar</button></div>
      <ul class="lista simple">${cons.map(c => `<li class="fila entre"><b>${esc(c.nombre)}</b><span class="fila"><button class="btn sec chico" data-cons="${c.id}">Renombrar</button><button class="btn sec chico peligro-txt" data-borrar-cons="${c.id}">Quitar</button></span></li>`).join('')}</ul></div>
  </div>`;

  const formProf = (p = {}) => {
    const m = modal(`<h3>${p.id ? 'Editar profesional' : 'Nuevo profesional'}</h3><form id="f-prof">
      <label>Nombre (como sale en recetas)<input name="nombre" required maxlength="60" value="${esc(p.nombre || '')}" placeholder="Dra. Laura Gómez"></label>
      <div class="grid2"><label>Especialidad<input name="especialidad" maxlength="40" value="${esc(p.especialidad || '')}" placeholder="Odontología general"></label>
      <label>Registro profesional<input name="registro" maxlength="30" value="${esc(p.registro || '')}"></label></div>
      <fieldset class="colores"><legend>Color en la agenda</legend>${COLORES.map(c => `<label><input type="radio" name="color" value="${c}" ${(p.color || COLORES[activos.length % COLORES.length]) === c ? 'checked' : ''}><i style="background:${c}"></i></label>`).join('')}</fieldset>
      ${p.id ? `<label class="check"><input type="checkbox" name="inactivo" ${p.inactivo ? 'checked' : ''}> Inactivo (ya no atiende; libera un cupo del plan)</label>` : ''}
      <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`);
    $('#f-prof', m).onsubmit = ev => {
      ev.preventDefault();
      intentar(async () => {
        const d = datosForm(ev.target);
        const inactivo = d.inactivo === 'on';
        const ocupaCupo = !inactivo && (!p.id || p.inactivo);
        if (ocupaCupo) {
          const r = estado.dentroDelPlan('profesionales', activos.length);
          if (!r.ok) throw new Error(`Tu plan ${r.plan} permite ${r.limite} profesional(es). Sube de plan para agregar más.`);
        }
        await db.guardar('profesionales', { ...p, id: p.id || uid(), nombre: d.nombre.trim(), especialidad: d.especialidad.trim(), registro: d.registro.trim(), color: d.color, inactivo });
        m.cerrar(); toast('Profesional guardado'); recargar();
      });
    };
  };
  const formCons = (c = {}) => {
    const m = modal(`<h3>${c.id ? 'Renombrar consultorio' : 'Nuevo consultorio'}</h3><form id="f-cons">
      <label>Nombre<input name="nombre" required maxlength="40" value="${esc(c.nombre || '')}" placeholder="Consultorio 2"></label>
      <div class="acciones"><button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`, { ancho: 420 });
    $('#f-cons', m).onsubmit = ev => {
      ev.preventDefault();
      intentar(async () => {
        if (!c.id) { const r = estado.dentroDelPlan('consultorios', cons.length); if (!r.ok) throw new Error(`Tu plan ${r.plan} permite ${r.limite} consultorio(s). Sube de plan para agregar más.`); }
        await db.guardar('consultorios', { ...c, id: c.id || uid(), nombre: datosForm(ev.target).nombre.trim() });
        m.cerrar(); recargar();
      });
    };
  };
  $('#nuevo-prof', el).onclick = () => formProf();
  $('#nuevo-cons', el).onclick = () => formCons();
  el.querySelectorAll('[data-prof]').forEach(b => { b.onclick = () => formProf(profs.find(p => p.id === b.dataset.prof)); });
  el.querySelectorAll('[data-cons]').forEach(b => { b.onclick = () => formCons(cons.find(c => c.id === b.dataset.cons)); });
  el.querySelectorAll('[data-borrar-cons]').forEach(b => {
    b.onclick = async () => { if (await confirmar('¿Quitar este consultorio? Las citas ya agendadas no se borran.', { si: 'Quitar', peligro: true })) intentar(async () => { await db.borrar('consultorios', b.dataset.borrarCons); recargar(); }); };
  });
}

/* ---------- Catálogo de tratamientos ---------- */
async function catalogo(el, recargar) {
  const lista = (await db.todos('tratamientos')).sort((a, b) => a.nombre.localeCompare(b.nombre));
  el.innerHTML = `<div class="tarjeta"><div class="fila entre"><h2>Tratamientos y precios</h2><button class="btn chico" id="nuevo">+ Tratamiento</button></div>
    <p class="muted">Los precios iniciales son de ejemplo: pon los tuyos. Se usan en los presupuestos.</p>
    <ul class="lista simple">${lista.map(t => `<li class="fila entre"><span>${esc(t.nombre)}</span><span class="fila"><b>${dinero(t.precio)}</b><button class="btn sec chico" data-t="${t.id}">Editar</button></span></li>`).join('')}</ul></div>`;
  const form = (t = {}) => {
    const m = modal(`<h3>${t.id ? 'Editar tratamiento' : 'Nuevo tratamiento'}</h3><form id="f-t">
      <label>Nombre<input name="nombre" required maxlength="80" value="${esc(t.nombre || '')}"></label>
      <label>Precio (COP)<input type="number" name="precio" min="0" step="1000" required value="${t.precio ?? ''}"></label>
      <div class="acciones">${t.id ? '<button type="button" class="btn sec peligro-txt" id="borrar">Eliminar</button>' : ''}<button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`, { ancho: 440 });
    $('#f-t', m).onsubmit = ev => {
      ev.preventDefault();
      intentar(async () => { const d = datosForm(ev.target); await db.guardar('tratamientos', { ...t, id: t.id || uid(), nombre: d.nombre.trim(), precio: Math.round(Number(d.precio) || 0) }); m.cerrar(); recargar(); });
    };
    const b = $('#borrar', m);
    if (b) b.onclick = () => intentar(async () => { await db.borrar('tratamientos', t.id); m.cerrar(); recargar(); });
  };
  $('#nuevo', el).onclick = () => form();
  el.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => form(lista.find(t => t.id === b.dataset.t)); });
}

/* ---------- Plantillas de consentimiento ---------- */
async function plantillas(el, recargar) {
  const lista = (await db.todos('plantillas')).sort((a, b) => a.nombre.localeCompare(b.nombre));
  el.innerHTML = `<div class="tarjeta"><div class="fila entre"><h2>Plantillas de consentimiento</h2><button class="btn chico" id="nueva">+ Plantilla</button></div>
    <p class="muted">Variables disponibles: <span class="mono">{paciente} {documento} {profesional} {clinica} {tratamiento} {fecha}</span>. Revisa los textos con tu asesor: cada clínica es responsable de sus consentimientos.</p>
    <ul class="lista simple">${lista.map(x => `<li class="fila entre"><span>${esc(x.nombre)}</span><button class="btn sec chico" data-p="${x.id}">Editar</button></li>`).join('')}</ul></div>`;
  const form = (x = { tipo: 'consentimiento' }) => {
    const m = modal(`<h3>${x.id ? 'Editar plantilla' : 'Nueva plantilla'}</h3><form id="f-pl">
      <label>Nombre<input name="nombre" required maxlength="80" value="${esc(x.nombre || '')}"></label>
      <label>Texto<textarea name="cuerpo" rows="12" required>${esc(x.cuerpo || '')}</textarea></label>
      <div class="acciones">${x.id ? '<button type="button" class="btn sec peligro-txt" id="borrar">Eliminar</button>' : ''}<button type="button" class="btn sec" data-cerrar>Cancelar</button><button class="btn">Guardar</button></div></form>`, { ancho: 720 });
    $('#f-pl', m).onsubmit = ev => {
      ev.preventDefault();
      intentar(async () => { const d = datosForm(ev.target); await db.guardar('plantillas', { ...x, id: x.id || uid(), nombre: d.nombre.trim(), cuerpo: d.cuerpo }); m.cerrar(); recargar(); });
    };
    const b = $('#borrar', m);
    if (b) b.onclick = () => intentar(async () => { await db.borrar('plantillas', x.id); m.cerrar(); recargar(); });
  };
  $('#nueva', el).onclick = () => form();
  el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => form(lista.find(x => x.id === b.dataset.p)); });
}

/* ---------- Licencia ---------- */
async function licencia(el) {
  const e = estado.get();
  const historial = await db.leerConfig('licencias', []);
  const wa = texto => `https://wa.me/${VENDEDOR.whatsapp}?text=${encodeURIComponent(texto)}`;
  const ref = e.datos ? ` (licencia ${e.datos.id})` : '';
  el.innerHTML = `<div class="tarjeta">
    <h2>Tu licencia</h2>
    ${e.modo === 'SIN' ? '<p>No hay licencia activa. La app está en modo solo lectura.</p>' : `
    <dl class="datos"><dt>Titular</dt><dd>${esc(e.datos.n)}</dd><dt>Plan</dt><dd>${esc(e.plan.nombre)} · ${e.plan.profesionales} profesional(es), ${e.plan.consultorios} consultorio(s)</dd>
    <dt>Tipo</dt><dd>${esc(e.tipo.nombre)}</dd><dt>Estado</dt><dd>${e.modo === 'VENCIDA' ? `<b class="rojo">Vencida el ${fechaLarga(e.datos.x)}</b>` : e.datos.x ? `Activa hasta el ${fechaLarga(e.datos.x)} (${e.diasRestantes} día(s))` : 'Activa, sin vencimiento'}</dd>
    <dt>N.º de licencia</dt><dd class="mono">${esc(e.datos.id)}</dd></dl>`}
    <div class="fila envolver">
      <a class="btn" href="#/activar">Activar otra licencia</a>
      <a class="btn verde" target="_blank" rel="noopener" href="${wa(`Hola, quiero ${e.modo === 'SIN' || e.tipo?.demo ? 'comprar' : 'renovar'} SONRISA SMART CO${ref}.`)}">${e.modo === 'SIN' || e.tipo?.demo ? 'Comprar licencia' : 'Renovar'}</a>
      <a class="btn sec" href="index.html#planes">Ver planes</a>
    </div></div>
  <div class="tarjeta"><h2>Planes</h2><ul class="lista simple">${Object.values(PLANES).map(p => `<li><b>${p.nombre}</b> — ${p.profesionales} profesional(es), ${p.consultorios} consultorio(s)</li>`).join('')}</ul></div>
  ${historial.length ? `<div class="tarjeta"><h2>Licencias activadas en este equipo</h2><ul class="lista simple">${historial.slice().reverse().map(h => `<li><span class="mono">${esc(h.id)}</span> · ${esc(h.tipo)} · ${esc(h.plan)} · ${fechaLarga(h.activada.slice(0, 10))}</li>`).join('')}</ul></div>` : ''}`;
}

/* ---------- Copia de seguridad ---------- */
async function copia(el) {
  const ultima = await db.leerConfig('ultimaCopia');
  el.innerHTML = `<div class="tarjeta"><h2>Copia de seguridad</h2>
    <p>Tus datos viven solo en este equipo. Descarga una copia cada semana y guárdala en tu Drive o en una USB. Con ella puedes pasar todo a otro computador o celular.</p>
    <p class="muted">Última copia: ${ultima ? fechaLarga(ultima) : 'nunca'}</p>
    <div class="fila envolver"><button class="btn" id="exportar">Descargar copia</button>
    <label class="btn sec">Restaurar una copia<input type="file" accept=".json,application/json" id="restaurar" hidden></label></div>
    <p class="muted">Descargar la copia funciona siempre, incluso con la licencia vencida. Restaurar reemplaza los datos de este equipo.</p></div>`;
  $('#exportar', el).onclick = async () => {
    const c = await db.exportarTodo();
    descargar(`sonrisa-smart-copia-${fechaISO()}.json`, JSON.stringify(c));
    await db.escribirConfig('ultimaCopia', fechaISO());
    toast('Copia descargada'); copia(el);
  };
  $('#restaurar', el).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!(await confirmar('Se reemplazarán TODOS los datos de este equipo por los de la copia.', { si: 'Restaurar', peligro: true }))) return;
    intentar(async () => {
      let c;
      try { c = JSON.parse(await f.text()); } catch { throw new Error('El archivo está dañado o no es una copia.'); }
      await db.importarTodo(c);
      toast('Copia restaurada'); ir('#/inicio');
    });
  };
}
