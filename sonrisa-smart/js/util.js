// Utilidades compartidas: HTML seguro, fechas, dinero, avisos, ventanas y WhatsApp.

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const pad = n => String(n).padStart(2, '0');
/** Fecha local en formato AAAA-MM-DD. */
export const fechaISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const horaHM = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const deISO = s => { const [a, m, d] = String(s).split('-').map(Number); return new Date(a, m - 1, d); };
export const sumarDias = (iso, n) => { const d = deISO(iso); d.setDate(d.getDate() + n); return fechaISO(d); };
export const diasEntre = (desde, hasta) => Math.round((deISO(hasta) - deISO(desde)) / 86400000);

const fmtFecha = new Intl.DateTimeFormat('es-CO', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtFechaLarga = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
export const fechaCorta = iso => iso ? fmtFecha.format(deISO(iso)) : '';
export const fechaLarga = iso => iso ? fmtFechaLarga.format(deISO(iso)) : '';

export function hora12(hm) {
  if (!hm) return '';
  const [h, m] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

const fmtCOP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export const dinero = n => fmtCOP.format(Math.round(Number(n) || 0));

export function edad(nacimiento) {
  if (!nacimiento) return '';
  const n = deISO(nacimiento), h = new Date();
  let a = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--;
  return a >= 0 ? `${a} años` : '';
}

export const nombreCompleto = p => p ? `${p.nombres || ''} ${p.apellidos || ''}`.trim() : '';

/** Teléfono para WhatsApp: si es un celular colombiano de 10 dígitos, le pone el 57. */
export function telWhatsApp(tel) {
  let t = String(tel || '').replace(/\D/g, '');
  if (t.length === 10 && t.startsWith('3')) t = '57' + t;
  return t;
}
export const enlaceWhatsApp = (tel, texto) => `https://wa.me/${telWhatsApp(tel)}?text=${encodeURIComponent(texto)}`;

export function toast(texto, tipo = 'ok') {
  let caja = $('#toasts');
  if (!caja) { caja = document.createElement('div'); caja.id = 'toasts'; document.body.append(caja); }
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.textContent = texto;
  caja.append(t);
  setTimeout(() => t.classList.add('sale'), 2600);
  setTimeout(() => t.remove(), 3000);
}

/** Abre una ventana con el HTML dado. Devuelve el elemento del cuadro. `alCerrar` se llama al cerrarla. */
export function modal(html, { ancho = 560, alCerrar } = {}) {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal" role="dialog" aria-modal="true" style="max-width:${ancho}px">${html}</div>`;
  const cerrar = () => { fondo.remove(); document.removeEventListener('keydown', tecla); alCerrar?.(); };
  const tecla = e => { if (e.key === 'Escape') cerrar(); };
  fondo.addEventListener('click', e => { if (e.target === fondo || e.target.closest('[data-cerrar]')) cerrar(); });
  document.addEventListener('keydown', tecla);
  document.body.append(fondo);
  const primero = fondo.querySelector('input:not([type=hidden]), select, textarea');
  primero?.focus();
  const caja = fondo.firstElementChild;
  caja.cerrar = cerrar;
  return caja;
}

export function confirmar(texto, { si = 'Sí, continuar', peligro = false } = {}) {
  return new Promise(res => {
    let respuesta = false;
    const m = modal(`<h3>¿Seguro?</h3><p>${esc(texto)}</p>
      <div class="acciones"><button class="btn sec" data-cerrar>Cancelar</button>
      <button class="btn ${peligro ? 'peligro' : ''}" data-si>${esc(si)}</button></div>`, { ancho: 420, alCerrar: () => res(respuesta) });
    m.querySelector('[data-si]').onclick = () => { respuesta = true; m.cerrar(); };
  });
}

/** Lee un formulario como objeto (los números quedan como texto; cada vista los convierte). */
export const datosForm = form => Object.fromEntries(new FormData(form).entries());

export function leerArchivoComoDataURL(archivo) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(archivo); });
}

/** Reduce una imagen (logo) para no llenar el almacenamiento. */
export async function reducirImagen(archivo, max = 360) {
  const url = await leerArchivoComoDataURL(archivo);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

export function descargar(nombre, contenido, tipo = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  a.download = nombre;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
