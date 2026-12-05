// Licencias de SONRISA SMART CO.
// Una licencia es un texto firmado con ECDSA P-256 / SHA-256:  SS1.<datos base64url>.<firma base64url>
// La app solo tiene la clave pública: comprueba licencias sin internet, pero no puede fabricarlas.
// La clave privada vive únicamente en el archivo del dueño y en su generador (nunca en el repositorio).

export const PREFIJO = 'SS1';
export const PRODUCTO = 'SONRISA SMART CO';

export const CLAVE_PUBLICA = { kty: 'EC', crv: 'P-256', x: '5gOOcufW3bzu4Et6-8XV6UCbzblWA82Vq-Fv7mpEyWI', y: 'JxMyiwrGAxFYi7MSHuScxr_rq1JiJDUQr_VPsisIh_c' };

/** Planes: cuántos profesionales y consultorios (sillones) permite cada uno. */
export const PLANES = {
  PERSONAL: { nombre: 'Personal', profesionales: 1, consultorios: 2 },
  CLINICA: { nombre: 'Clínica', profesionales: 3, consultorios: 5 },
  PRO: { nombre: 'Pro', profesionales: 10, consultorios: 15 },
};

/** Tipos de licencia. Las demos duran 7, 12 o 21 días. `meses` o `dias` fijan el vencimiento; ninguno = vitalicia. */
export const TIPOS = {
  DEMO7: { nombre: 'Demo 7 días', dias: 7, demo: true },
  DEMO12: { nombre: 'Demo 12 días', dias: 12, demo: true },
  DEMO21: { nombre: 'Demo 21 días', dias: 21, demo: true },
  MENSUAL: { nombre: 'Mensual', meses: 1 },
  TRIMESTRAL: { nombre: 'Trimestral', meses: 3 },
  ANUAL: { nombre: 'Anual', meses: 12 },
  VITALICIA: { nombre: 'Vitalicia (pago único)' },
};

export const aBase64Url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function deBase64Url(s) {
  const t = String(s);
  const b = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}

/** Saca la licencia de un texto pegado (sirve también con el enlace de activación completo). */
export function extraer(texto) {
  const m = String(texto || '').match(/SS1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
  return m ? m[0] : null;
}

/** Fecha de vencimiento (AAAA-MM-DD) para un tipo, contando desde `desde`. null = no vence. */
export function calcularVencimiento(tipo, desde) {
  const t = TIPOS[tipo];
  if (!t) throw new Error('Tipo de licencia desconocido');
  const [a, m, d] = desde.split('-').map(Number);
  let f;
  if (t.dias) f = new Date(a, m - 1, d + t.dias - 1); // demo de 7 días: hoy cuenta como el día 1
  else if (t.meses) {
    f = new Date(a, m - 1 + t.meses, d);
    if (f.getDate() !== d) f = new Date(a, m - 1 + t.meses + 1, 0); // 31 de enero + 1 mes = 28/29 de febrero
  } else return null;
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
}

/** Separa datos y firma sin verificar. */
export function leer(licencia) {
  const l = extraer(licencia);
  if (!l) return null;
  const [, d, f] = l.split('.');
  try {
    const bytes = deBase64Url(d);
    const datos = JSON.parse(new TextDecoder().decode(bytes));
    if (datos?.v !== 1 || !datos.id || !datos.n || !PLANES[datos.p] || !TIPOS[datos.t]) return null;
    return { datos, bytes, firma: deBase64Url(f), texto: l };
  } catch {
    return null;
  }
}

/** Comprueba la firma. `subtle` es crypto.subtle (navegador o Node). */
export async function verificar(licencia, subtle = globalThis.crypto?.subtle, clave = CLAVE_PUBLICA) {
  const l = leer(licencia);
  if (!l) return { ok: false, motivo: 'Ese código no es una licencia de SONRISA SMART. Revisa que lo copiaste completo.' };
  if (!subtle) return { ok: false, motivo: 'Este navegador no puede comprobar licencias. Abre la app desde su enlace https.' };
  try {
    const k = await subtle.importKey('jwk', clave, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, l.firma, l.bytes);
    return ok ? { ok: true, datos: l.datos, texto: l.texto } : { ok: false, motivo: 'La licencia no es válida. Revisa que la copiaste completa.' };
  } catch {
    return { ok: false, motivo: 'La licencia no es válida. Revisa que la copiaste completa.' };
  }
}

/** Firma una licencia. Solo lo usa el generador del dueño, que tiene la clave privada. */
export async function firmar(datos, clavePrivada, subtle = globalThis.crypto?.subtle) {
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, ...datos }));
  const k = await subtle.importKey('jwk', clavePrivada, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const firma = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, bytes);
  return `${PREFIJO}.${aBase64Url(bytes)}.${aBase64Url(firma)}`;
}

/**
 * Estado de una licencia ya verificada en una fecha dada.
 * @returns {{modo:'ACTIVA'|'VENCIDA', datos, plan, tipo, diasRestantes:number|null}}
 */
export function evaluar(datos, hoy) {
  const plan = PLANES[datos.p], tipo = TIPOS[datos.t];
  if (!datos.x) return { modo: 'ACTIVA', datos, plan, tipo, diasRestantes: null };
  const dias = Math.round((Date.parse(datos.x + 'T00:00:00Z') - Date.parse(hoy + 'T00:00:00Z')) / 86400000);
  return { modo: dias >= 0 ? 'ACTIVA' : 'VENCIDA', datos, plan, tipo, diasRestantes: dias };
}
