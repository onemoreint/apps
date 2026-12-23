// Motor del panel: reglas de negocio puras (sin pantalla ni almacenamiento).
export const ESTADOS = ['Por iniciar', 'En curso', 'En revisión', 'Entregado', 'Pausado'];
export const TARIFAS = { unico: 675000, mensual: 150000, dominio: 130000, qr: 70000 };

export const vacio = () => ({ version: 1, clientes: [], proyectos: [], cobros: [], tarifas: { ...TARIFAS }, ultimaCopia: null });
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const dos = (n) => String(n).padStart(2, '0');
export const aTexto = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const hoy = () => aTexto(new Date());
export const esFecha = (f) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f || '')) return false;
  const [a, m, d] = f.split('-').map(Number);
  return aTexto(new Date(a, m - 1, d)) === f;
};
const utc = (f) => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const diasEntre = (desde, hasta) => Math.round((utc(hasta) - utc(desde)) / 864e5);

export function sumarDias(f, n) {
  const [a, m, d] = f.split('-').map(Number);
  return aTexto(new Date(a, m - 1, d + n));
}
// Suma un mes conservando el día de corte: 31 ene → 28 feb → 31 mar.
export function sumarMes(f, dia) {
  const [a, m, d] = f.split('-').map(Number);
  const ultimo = new Date(a, m + 1, 0).getDate();
  return aTexto(new Date(a, m, Math.min(dia || d, ultimo)));
}

export const aPesos = (t) => Number(String(t ?? '').replace(/\D/g, '')) || 0;
export const pesos = (n) => '$' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Deja el número listo para wa.me; un celular colombiano de 10 dígitos recibe el 57.
export function telefono(t) {
  const n = String(t || '').replace(/\D/g, '').replace(/^00/, '');
  if (/^3\d{9}$/.test(n)) return '57' + n;
  return n.length >= 11 && n.length <= 15 ? n : '';
}

export function estadoCobro(c, dia = hoy()) {
  if (c.pagado) return 'Pagado';
  const d = diasEntre(dia, c.vence);
  return d < 0 ? 'Vencido' : d === 0 ? 'Vence hoy' : 'Pendiente';
}
const suma = (l) => l.reduce((t, c) => t + c.valor, 0);

export function resumen(db, dia = hoy()) {
  const mes = dia.slice(0, 7);
  const deben = db.cobros.filter((c) => !c.pagado);
  const vencidos = deben.filter((c) => c.vence < dia);
  const [a, m] = mes.split('-').map(Number);
  const meses = [5, 4, 3, 2, 1, 0].map((n) => {
    const clave = aTexto(new Date(a, m - 1 - n, 1)).slice(0, 7);
    return { clave, total: suma(db.cobros.filter((c) => c.pagado && c.pagado.startsWith(clave))) };
  });
  return {
    recibidoMes: meses[5].total,
    porCobrar: suma(deben), nPorCobrar: deben.length,
    vencido: suma(vencidos), nVencidos: vencidos.length,
    activos: db.proyectos.filter((p) => !['Entregado', 'Pausado'].includes(p.estado)).length,
    meses,
    cobrar: deben.filter((c) => diasEntre(dia, c.vence) <= 7).sort((x, y) => x.vence.localeCompare(y.vence)),
    entregas: db.proyectos.filter((p) => p.entrega && !['Entregado', 'Pausado'].includes(p.estado)).sort((x, y) => x.entrega.localeCompare(y.entrega)),
  };
}

// Marca pagado. Si es mensual, deja creado el cobro del mes siguiente (una sola vez).
export function pagar(db, id, fecha = hoy()) {
  const c = db.cobros.find((x) => x.id === id);
  if (!c || c.pagado) return null;
  c.pagado = fecha;
  if (!c.mensual) return null;
  const dia = c.dia || Number(c.vence.slice(8));
  const sig = { ...c, id: nuevoId(), vence: sumarMes(c.vence, dia), dia, pagado: null, siguiente: null };
  c.siguiente = sig.id;
  db.cobros.push(sig);
  return sig;
}
// Devuelve el cobro a pendiente y quita el mes siguiente si todavía no se ha pagado.
export function anularPago(db, id) {
  const c = db.cobros.find((x) => x.id === id);
  if (!c) return;
  c.pagado = null;
  const sig = db.cobros.find((x) => x.id === c.siguiente);
  if (sig && !sig.pagado) db.cobros = db.cobros.filter((x) => x !== sig);
  if (!sig || !sig.pagado) c.siguiente = null;
  else c.mensual = false; // el mes siguiente ya existe y está pagado: no se duplica
}

// Cobros que se crean junto con un proyecto nuevo.
export function cobrosDeProyecto(p, { modo, valor, dominio, qr, vence }, tarifas = TARIFAS) {
  const base = { clienteId: p.clienteId, proyectoId: p.id, vence, dia: Number(vence.slice(8)), pagado: null, siguiente: null, mensual: false };
  const l = [];
  if (modo === 'unico' && valor > 0) l.push({ ...base, concepto: p.nombre, valor });
  if (modo === 'mensual' && valor > 0) l.push({ ...base, concepto: `Mensualidad · ${p.nombre}`, valor, mensual: true });
  if (dominio && tarifas.dominio > 0) l.push({ ...base, concepto: 'Dominio propio', valor: tarifas.dominio });
  if (qr && tarifas.qr > 0) l.push({ ...base, concepto: 'QR impreso', valor: tarifas.qr });
  return l.map((c) => ({ ...c, id: nuevoId() }));
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = (f) => `${Number(f.slice(8))} de ${MESES[Number(f.slice(5, 7)) - 1]}`;
export const mesCorto = (clave) => MESES[Number(clave.slice(5, 7)) - 1].slice(0, 3);

export function mensajeCobro(cliente, c, dia = hoy()) {
  const saludo = `Hola, ${cliente.contacto || cliente.nombre}. ¿Cómo va todo?`;
  const e = estadoCobro(c, dia);
  const cuando = e === 'Vencido' ? `venció el ${fechaLarga(c.vence)} y sigue pendiente` : e === 'Vence hoy' ? 'vence hoy' : `vence el ${fechaLarga(c.vence)}`;
  const cierre = e === 'Vencido'
    ? 'Si ya hiciste el pago, envíame el comprobante y lo registro. Si no, ¿qué día te queda bien?'
    : 'Cuando hagas el pago, envíame el comprobante y lo registro.';
  return `${saludo}\n\nTe escribo por el pago de «${c.concepto}», por ${pesos(c.valor)}: ${cuando}. ${cierre}\n\nJosé Lugo · JC Soluciones Tecnológicas`;
}

// Revisa una copia de seguridad antes de aceptarla. Lanza error si no es del panel.
export function validar(d) {
  if (!d || !['clientes', 'proyectos', 'cobros'].every((k) => Array.isArray(d[k]))) throw new Error('El archivo no es una copia de este panel.');
  const t = (v) => (v == null ? '' : String(v));
  const conId = (l) => l.filter((x) => x && x.id);
  const clientes = conId(d.clientes).filter((c) => t(c.nombre)).map((c) => ({ id: t(c.id), nombre: t(c.nombre), tipo: t(c.tipo), municipio: t(c.municipio), contacto: t(c.contacto), whatsapp: t(c.whatsapp), notas: t(c.notas) }));
  const hayCliente = new Set(clientes.map((c) => c.id));
  const proyectos = conId(d.proyectos).filter((p) => hayCliente.has(t(p.clienteId))).map((p) => ({
    id: t(p.id), clienteId: t(p.clienteId), nombre: t(p.nombre), estado: ESTADOS.includes(p.estado) ? p.estado : ESTADOS[0],
    entrega: esFecha(p.entrega) ? p.entrega : '', enlace: t(p.enlace),
  }));
  const hayProyecto = new Set(proyectos.map((p) => p.id));
  const cobros = conId(d.cobros).filter((c) => hayCliente.has(t(c.clienteId)) && esFecha(c.vence)).map((c) => ({
    id: t(c.id), clienteId: t(c.clienteId), proyectoId: hayProyecto.has(t(c.proyectoId)) ? t(c.proyectoId) : '', concepto: t(c.concepto),
    valor: Math.max(0, Math.round(Number(c.valor) || 0)), vence: c.vence, dia: Number(c.dia) || Number(c.vence.slice(8)),
    mensual: !!c.mensual, pagado: esFecha(c.pagado) ? c.pagado : null, siguiente: c.siguiente ? t(c.siguiente) : null,
  }));
  const tarifas = Object.fromEntries(Object.entries(TARIFAS).map(([k, v]) => [k, Number.isFinite(d.tarifas?.[k]) ? d.tarifas[k] : v]));
  return { version: 1, clientes, proyectos, cobros, tarifas, ultimaCopia: esFecha(d.ultimaCopia) ? d.ultimaCopia : null };
}

// Negocios inventados para mostrar el panel sin exponer clientes reales.
export function ejemplo(dia = hoy()) {
  const db = vacio();
  const cl = (id, nombre, tipo, municipio, contacto) => db.clientes.push({ id, nombre, tipo, municipio, contacto, whatsapp: '312 638 7467', notas: '' }); // los recordatorios del ejemplo llegan a José
  cl('c1', 'Asados La Loma', 'Restaurante', 'La Estrella', 'Marta'); cl('c2', 'Barbería Don Filo', 'Barbería', 'Sabaneta', 'Andrés');
  cl('c3', 'Café Mirador', 'Café', 'Envigado', 'Lucía'); cl('c4', 'Arepas El Fogón', 'Comida rápida', 'Itagüí', 'Jairo');
  const pr = (id, clienteId, nombre, estado, dias) => db.proyectos.push({ id, clienteId, nombre, estado, entrega: sumarDias(dia, dias), enlace: '' });
  pr('p1', 'c1', 'Menú digital', 'En curso', 2); pr('p2', 'c2', 'Reservas en línea', 'Entregado', -40); pr('p3', 'c3', 'Menú digital', 'En revisión', 1); pr('p4', 'c4', 'Menú digital', 'Entregado', -75);
  let n = 0;
  const co = (clienteId, proyectoId, concepto, valor, dias, pagado, mensual = false) => {
    const vence = sumarDias(dia, dias);
    db.cobros.push({ id: 'k' + ++n, clienteId, proyectoId, concepto, valor, vence, dia: Number(vence.slice(8)), mensual, pagado: pagado ? vence : null, siguiente: null });
  };
  co('c4', 'p4', 'Menú digital', 675000, -75, true); co('c2', 'p2', 'Reservas en línea', 675000, -42, true); co('c2', 'p2', 'Dominio propio', 130000, -42, true);
  co('c4', 'p4', 'Dominio propio', 130000, -110, true); co('c1', 'p1', 'Dominio propio', 130000, 0, true);
  co('c4', 'p4', 'QR impreso', 70000, -6, false); co('c3', 'p3', 'Mensualidad · Menú digital', 150000, 0, false, true); co('c1', 'p1', 'Menú digital', 675000, 4, false);
  return db;
}
