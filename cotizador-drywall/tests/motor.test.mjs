import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cotizar, precioUnitario, cop, cantidadTxt } from '../js/motor.js';
import { CATALOGO, CIUDADES } from '../js/precios.js';

const item = (id) => CATALOGO.find((c) => c.id === id);
const ciudad = (id) => CIUDADES.find((c) => c.id === id);

test('el muro 2 caras reproduce exacto la tabla de cada ciudad', () => {
  for (const c of CIUDADES) {
    assert.equal(precioUnitario(item('muro-2-caras'), c, 0), c.min, `${c.nombre} mínimo`);
    assert.equal(precioUnitario(item('muro-2-caras'), c, 0.5), c.prom, `${c.nombre} promedio`);
    assert.equal(precioUnitario(item('muro-2-caras'), c, 1), c.max, `${c.nombre} máximo`);
  }
});

test('la tabla general deja los rangos de la guía sin tocar', () => {
  const g = ciudad('general');
  for (const it of CATALOGO) {
    assert.equal(precioUnitario(it, g, 0), it.min, it.id);
    assert.equal(precioUnitario(it, g, 1), it.max, it.id);
  }
});

test('ciudad intermedia ≈ 37% menos que Bogotá en el promedio', () => {
  const b = precioUnitario(item('cielo-plano'), ciudad('bogota'), 0.5);
  const i = precioUnitario(item('cielo-plano'), ciudad('intermedia'), 0.5);
  const menos = 1 - i / b;
  assert.ok(menos > 0.36 && menos < 0.38, `diferencia ${menos}`);
});

test('ejemplo de la guía (pág. 8): muro 20 m² en ciudad intermedia = $750.000', () => {
  const r = cotizar({
    ciudadId: 'intermedia',
    nivel: 1, // la guía usó $22.000, que es el máximo de ciudad intermedia
    masilladoPct: 0.25,
    partidas: [{ itemId: 'muro-2-caras', cantidad: 20, masillado: true, pinturaId: 'pintura-vinilo', pinturaCaras: 1, pinturaPrecioManual: 10000 }],
  });
  const l = r.lineas[0];
  assert.equal(l.montaje, 440000);
  assert.equal(l.masillado.valor, 110000);
  assert.equal(l.pintura.valor, 200000);
  assert.equal(r.total, 750000);
  assert.deepEqual(r.advertencias, []);
});

test('valores "terminado" de la guía (pág. 6): montaje + 20% a 35%', () => {
  const g = 'general';
  const terminado = (itemId, nivel, pct) =>
    cotizar({ ciudadId: g, nivel, masilladoPct: pct, partidas: [{ itemId, cantidad: 1, masillado: true }] }).total;
  assert.equal(terminado('muro-2-caras', 0, 0.20), 26400);
  assert.equal(terminado('muro-2-caras', 1, 0.35), 40500);
  assert.equal(terminado('cielo-plano', 0, 0.20), 30000);
  assert.equal(terminado('cielo-plano', 1, 0.35), 47250);
});

test('ejemplo de ajuste (pág. 9): cielo $35.000 + 20% = $42.000/m²', () => {
  const r = cotizar({ ciudadId: 'general', nivel: 1, partidas: [{ itemId: 'cielo-plano', cantidad: 1 }], factores: { complejidad: 0.2 } });
  assert.equal(r.subtotal, 35000);
  assert.equal(r.totalAjustes, 7000);
  assert.equal(r.total, 42000);
});

test('la pintura de un muro 2 caras puede cubrir ambas caras, nunca más', () => {
  const r = cotizar({ ciudadId: 'general', partidas: [
    { itemId: 'muro-2-caras', cantidad: 10, pinturaId: 'pintura-vinilo', pinturaCaras: 2 },
    { itemId: 'muro-1-cara', cantidad: 10, pinturaId: 'pintura-vinilo', pinturaCaras: 2 },
  ] });
  assert.equal(r.lineas[0].pintura.area, 20);
  assert.equal(r.lineas[1].pintura.area, 10);
});

test('elementos por metro lineal y otros cargos se suman', () => {
  const r = cotizar({ ciudadId: 'general', nivel: 0, partidas: [{ itemId: 'cenefa', cantidad: 12 }], otros: [{ concepto: 'Transporte', valor: 50000 }] });
  assert.equal(r.subtotal, 12 * 18000);
  assert.equal(r.total, 12 * 18000 + 50000);
  assert.equal(r.lineas[0].unidad, 'ml');
});

test('precio manual reemplaza el de la tabla', () => {
  const r = cotizar({ ciudadId: 'bogota', partidas: [{ itemId: 'muro-2-caras', cantidad: 2, precioManual: '$28.500' }] });
  assert.equal(r.lineas[0].origenPrecio, 'manual');
  assert.equal(r.lineas[0].precioUnitario, 28500);
  const r2 = cotizar({ ciudadId: 'bogota', partidas: [{ itemId: 'muro-2-caras', cantidad: 2, precioManual: 28500 }] });
  assert.equal(r2.lineas[0].precioUnitario, 28500);
  assert.equal(r2.total, 57000);
});

test('partidas incompletas o desconocidas no se suman y quedan avisadas', () => {
  const r = cotizar({ ciudadId: 'medellin', partidas: [{ itemId: 'muro-2-caras', cantidad: '' }, { itemId: 'no-existe', cantidad: 5 }] });
  assert.equal(r.total, 0);
  assert.equal(r.advertencias.length, 2);
});

test('tiempo estimado de montaje según el rendimiento de la cuadrilla', () => {
  const r = cotizar({ ciudadId: 'general', partidas: [
    { itemId: 'muro-2-caras', cantidad: 50 }, // 2 a 3,33 días
    { itemId: 'muro-diseno', cantidad: 5 },   // sin dato
  ] });
  assert.equal(r.tiempo.diasMin, 2);
  assert.equal(r.tiempo.diasMax, 4);
  assert.deepEqual(r.tiempo.sinRendimiento, ['Muro con curvas, nichos o diseño']);
});

test('formatos', () => {
  assert.equal(cop(750000), '$750.000');
  assert.equal(cop(1234567), '$1.234.567');
  assert.equal(cantidadTxt(12.5), '12,5');
});
