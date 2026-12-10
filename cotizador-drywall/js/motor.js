// Motor de cotización de drywall — cálculo puro, sin pantalla ni almacenamiento.
// Recibe una cotización (datos) y devuelve el desglose. Se puede importar tal cual
// desde OBRAIA u otra app: no depende del navegador.
//
// Regla: el motor calcula; quien cotiza revisa y decide. Ningún valor es definitivo.

import { CATALOGO, CIUDADES, FACTORES, MASILLADO, MURO_BASE, CUADRILLA } from './precios.js';

const BASE_PROM = (MURO_BASE.min + MURO_BASE.max) / 2;

/** Redondea al múltiplo indicado (por defecto, a $100: precios unitarios). Los valores van al peso. */
export function redondear(valor, paso = 100) {
  return Math.round(valor / paso) * paso;
}

function numero(v) {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : Number(v);
  return Number.isFinite(n) ? n : NaN;
}

/** Lee un valor en pesos: acepta "28.500", "$28.500", "28500" o 28500. */
export function pesos(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  const limpio = String(v ?? '').replace(/[$\s.]/g, '').replace(',', '.');
  if (limpio === '') return NaN;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : NaN;
}

function acotar(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/**
 * Factores de ciudad respecto a la tabla general, en los tres puntos del rango
 * (mínimo, promedio, máximo). Para el muro 2 caras reproducen exacto la tabla por ciudad.
 */
export function factoresCiudad(ciudad) {
  return {
    min: ciudad.min / MURO_BASE.min,
    prom: ciudad.prom / BASE_PROM,
    max: ciudad.max / MURO_BASE.max,
  };
}

/**
 * Precio unitario de mano de obra para una partida del catálogo.
 * nivel: 0 = mínimo del rango, 0,5 = promedio, 1 = máximo.
 */
export function precioUnitario(item, ciudad, nivel = 0.5) {
  const f = factoresCiudad(ciudad);
  const t = acotar(numero(nivel), 0, 1);
  const bajo = item.min * f.min;
  const medio = ((item.min + item.max) / 2) * f.prom;
  const alto = item.max * f.max;
  const v = t <= 0.5 ? bajo + (medio - bajo) * (t / 0.5) : medio + (alto - medio) * ((t - 0.5) / 0.5);
  return redondear(v);
}

/** Rango del precio unitario en esa ciudad (mínimo y máximo), para mostrar como referencia. */
export function rangoUnitario(item, ciudad) {
  return { min: precioUnitario(item, ciudad, 0), prom: precioUnitario(item, ciudad, 0.5), max: precioUnitario(item, ciudad, 1) };
}

/**
 * Calcula una cotización.
 *
 * cotizacion = {
 *   ciudadId: 'medellin', nivel: 0.5, masilladoPct: 0.25,
 *   partidas: [{ id, itemId, cantidad, precioManual?, masillado?, pinturaId?, pinturaCaras?, pinturaPrecioManual?, detalle? }],
 *   factores: { complejidad: 0.2, ... },      // solo los marcados, con su porcentaje
 *   otros: [{ concepto, valor }]              // materiales, transporte, etc. (valor fijo)
 * }
 */
export function cotizar(cotizacion, datos = {}) {
  const catalogo = datos.catalogo || CATALOGO;
  const ciudades = datos.ciudades || CIUDADES;
  const listaFactores = datos.factores || FACTORES;

  const advertencias = [];
  const ciudad = ciudades.find((c) => c.id === cotizacion.ciudadId) || ciudades[0];
  if (cotizacion.ciudadId && ciudad.id !== cotizacion.ciudadId) {
    advertencias.push(`Ciudad "${cotizacion.ciudadId}" no encontrada; se usó ${ciudad.nombre}.`);
  }
  const nivel = acotar(Number.isFinite(numero(cotizacion.nivel)) ? numero(cotizacion.nivel) : 0.5, 0, 1);
  const pctMasillado = acotar(
    Number.isFinite(numero(cotizacion.masilladoPct)) ? numero(cotizacion.masilladoPct) : MASILLADO.defecto,
    0, 1,
  );

  const lineas = [];
  let diasMin = 0;
  let diasMax = 0;
  const sinRendimiento = [];

  (cotizacion.partidas || []).forEach((p, i) => {
    const item = catalogo.find((c) => c.id === p.itemId);
    const cantidad = numero(p.cantidad);
    if (!item) {
      advertencias.push(`Partida ${i + 1}: tipo "${p.itemId}" no existe; no se sumó.`);
      return;
    }
    if (!(cantidad > 0)) {
      advertencias.push(`Partida ${i + 1} (${item.nombre}): falta la cantidad; no se sumó.`);
      return;
    }

    const manual = pesos(p.precioManual);
    const usaManual = manual > 0;
    const unitario = usaManual ? redondear(manual) : precioUnitario(item, ciudad, nivel);
    const montaje = redondear(unitario * cantidad, 1);

    // Encintado + masillado + lijado: % sobre el montaje (no aplica a una línea de solo pintura)
    let masillado = null;
    if (item.grupo !== 'pintura' && p.masillado) {
      masillado = { pct: pctMasillado, valor: redondear(montaje * pctMasillado, 1) };
    }

    // Pintura sobre la superficie de un muro o cielo: m² × caras pintadas
    let pintura = null;
    if ((item.grupo === 'muro' || item.grupo === 'cielo') && p.pinturaId) {
      const itemPintura = catalogo.find((c) => c.id === p.pinturaId && c.grupo === 'pintura');
      if (itemPintura) {
        const caras = acotar(Math.round(numero(p.pinturaCaras) || 1), 1, item.caras || 1);
        const area = cantidad * caras;
        const manualP = pesos(p.pinturaPrecioManual);
        const unitP = manualP > 0 ? redondear(manualP) : precioUnitario(itemPintura, ciudad, nivel);
        pintura = { item: itemPintura, caras, area, precioUnitario: unitP, origenPrecio: manualP > 0 ? 'manual' : 'tabla', valor: redondear(area * unitP, 1) };
      } else {
        advertencias.push(`Partida ${i + 1}: pintura "${p.pinturaId}" no existe; no se sumó.`);
      }
    }

    // Tiempo de montaje de la cuadrilla
    let dias = null;
    if (item.rinde) {
      dias = { min: cantidad / item.rinde[1], max: cantidad / item.rinde[0] };
      diasMin += dias.min;
      diasMax += dias.max;
    } else if (item.grupo === 'muro' || item.grupo === 'cielo') {
      sinRendimiento.push(item.nombre);
    }

    const total = montaje + (masillado ? masillado.valor : 0) + (pintura ? pintura.valor : 0);
    lineas.push({
      partidaId: p.id ?? i,
      item,
      detalle: (p.detalle || '').trim(),
      cantidad,
      unidad: item.unidad,
      precioUnitario: unitario,
      origenPrecio: usaManual ? 'manual' : 'tabla',
      rango: rangoUnitario(item, ciudad),
      montaje,
      masillado,
      pintura,
      dias,
      total,
    });
  });

  const subtotal = lineas.reduce((s, l) => s + l.total, 0);

  // Factores de ajuste: suman su porcentaje sobre el subtotal de mano de obra
  const ajustes = [];
  const marcados = cotizacion.factores || {};
  for (const f of listaFactores) {
    if (!(f.id in marcados)) continue;
    const pct = numero(marcados[f.id]);
    if (!(pct > 0)) continue;
    ajustes.push({ id: f.id, nombre: f.nombre, pct, valor: redondear(subtotal * pct, 1) });
  }
  const totalAjustes = ajustes.reduce((s, a) => s + a.valor, 0);

  const otros = (cotizacion.otros || [])
    .map((o) => ({ concepto: (o.concepto || '').trim() || 'Otro', valor: redondear(pesos(o.valor) || 0, 1) }))
    .filter((o) => o.valor !== 0);
  const totalOtros = otros.reduce((s, o) => s + o.valor, 0);

  return {
    ciudad,
    nivel,
    masilladoPct: pctMasillado,
    lineas,
    subtotal,
    ajustes,
    totalAjustes,
    manoDeObra: subtotal + totalAjustes,
    otros,
    totalOtros,
    total: subtotal + totalAjustes + totalOtros,
    tiempo: {
      cuadrilla: CUADRILLA,
      diasMin: Math.ceil(diasMin - 1e-9),
      diasMax: Math.ceil(diasMax - 1e-9),
      soloMontaje: true,
      sinRendimiento,
    },
    advertencias,
  };
}

/** Formato de pesos colombianos: 440000 → "$440.000". */
export function cop(valor) {
  const n = Math.round(Number(valor) || 0);
  const signo = n < 0 ? '-' : '';
  return signo + '$' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Cantidad con coma decimal: 12.5 → "12,5". */
export function cantidadTxt(n) {
  const r = Math.round(Number(n) * 100) / 100;
  return String(r).replace('.', ',');
}

export function pctTxt(fraccion) {
  return cantidadTxt(fraccion * 100) + '%';
}
