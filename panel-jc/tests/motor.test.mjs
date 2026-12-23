import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../js/motor.js';

test('fechas: el día de corte se conserva', () => {
  assert.equal(m.sumarMes('2027-01-31', 31), '2027-02-28');
  assert.equal(m.sumarMes('2027-02-28', 31), '2027-03-31');
  assert.equal(m.sumarMes('2026-12-23'), '2027-01-23');
  assert.equal(m.diasEntre('2026-12-23', '2027-01-01'), 9);
  assert.equal(m.esFecha('2026-02-30'), false);
});
test('pesos y teléfono', () => {
  assert.equal(m.pesos(675000), '$675.000'); assert.equal(m.pesos(1500000), '$1.500.000');
  assert.equal(m.aPesos('$ 675.000'), 675000);
  assert.equal(m.telefono('312 638 7467'), '573126387467'); assert.equal(m.telefono('+58 412 1234567'), '584121234567'); assert.equal(m.telefono('123'), '');
});
const base = () => {
  const db = m.vacio();
  db.clientes.push({ id: 'c', nombre: 'Café', contacto: 'Ana' });
  const p = { id: 'p', clienteId: 'c', nombre: 'Menú', estado: 'En curso', entrega: '2026-12-26' };
  db.proyectos.push(p);
  db.cobros.push(...m.cobrosDeProyecto(p, { modo: 'mensual', valor: 150000, dominio: true, qr: true, vence: '2026-12-20' }));
  return db;
};
test('proyecto crea sus cobros y el resumen cuadra', () => {
  const db = base(); const r = m.resumen(db, '2026-12-23');
  assert.equal(db.cobros.length, 3); assert.equal(r.porCobrar, 350000); assert.equal(r.vencido, 350000); assert.equal(r.activos, 1); assert.equal(r.recibidoMes, 0);
});
test('pagar mensualidad crea un solo mes siguiente; anular lo retira', () => {
  const db = base(); const id = db.cobros[0].id;
  const s = m.pagar(db, id, '2026-12-23'); m.pagar(db, id, '2026-12-23');
  assert.equal(s.vence, '2027-01-20'); assert.equal(db.cobros.length, 4);
  assert.equal(m.resumen(db, '2026-12-23').recibidoMes, 150000);
  m.anularPago(db, id); assert.equal(db.cobros.length, 3); assert.equal(db.cobros[0].pagado, null);
});
test('anular con el mes siguiente ya pagado no duplica cobros', () => {
  const db = base(); const id = db.cobros[0].id;
  const s = m.pagar(db, id, '2026-12-23'); m.pagar(db, s.id, '2027-01-20'); m.anularPago(db, id);
  const n = db.cobros.length; m.pagar(db, id, '2027-01-21'); assert.equal(db.cobros.length, n);
});
test('resumen de seis meses cruza el año', () => {
  assert.deepEqual(m.resumen(m.vacio(), '2027-02-10').meses.map((x) => x.clave), ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02']);
});
test('copia: rechaza archivos ajenos, limpia huérfanos y conserva lo válido', () => {
  assert.throws(() => m.validar({ hola: 1 }));
  const db = base(); assert.deepEqual(m.validar(JSON.parse(JSON.stringify(db))).cobros, db.cobros);
  db.cobros.push({ id: 'x', clienteId: 'nadie', vence: '2026-12-20', valor: 1 });
  assert.equal(m.validar(db).cobros.length, 3);
});
