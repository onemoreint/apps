// Pruebas: node --test tests/   (usa un par de claves de prueba; nunca la clave real)
import test from 'node:test';
import assert from 'node:assert/strict';
import { firmar, verificar, evaluar, calcularVencimiento, extraer, TIPOS } from '../js/licencia.js';
import { aplicar, pendientes, svg } from '../js/odontograma.js';

const { subtle } = globalThis.crypto;
const par = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const priv = await subtle.exportKey('jwk', par.privateKey);
const pub = await subtle.exportKey('jwk', par.publicKey);

test('demos de 7, 12 y 21 días cuentan el día de emisión', () => {
  assert.equal(calcularVencimiento('DEMO7', '2026-12-04'), '2026-12-10');
  assert.equal(calcularVencimiento('DEMO12', '2026-12-04'), '2026-12-15');
  assert.equal(calcularVencimiento('DEMO21', '2026-12-04'), '2026-12-24');
  assert.ok(TIPOS.DEMO7.demo && TIPOS.DEMO12.demo && TIPOS.DEMO21.demo);
});

test('mensual y anual; fin de mes; vitalicia sin vencimiento', () => {
  assert.equal(calcularVencimiento('MENSUAL', '2026-01-31'), '2026-02-28');
  assert.equal(calcularVencimiento('ANUAL', '2026-12-04'), '2027-12-04');
  assert.equal(calcularVencimiento('VITALICIA', '2026-12-04'), null);
});

test('firma válida, alterada y de otra clave', async () => {
  const lic = await firmar({ id: 'L-1', n: 'Clínica X', p: 'CLINICA', t: 'DEMO7', e: '2026-12-04', x: '2026-12-10' }, priv);
  assert.ok((await verificar(lic, subtle, pub)).ok);
  assert.ok((await verificar(`https://x/app.html#/activar?l=${lic}`, subtle, pub)).ok, 'acepta el enlace completo');
  const [a, d, f] = lic.split('.');
  const datos = JSON.parse(Buffer.from(d, 'base64url'));
  datos.x = '2099-01-01';
  const trampa = `${a}.${Buffer.from(JSON.stringify(datos)).toString('base64url')}.${f}`;
  assert.equal((await verificar(trampa, subtle, pub)).ok, false, 'no se puede alargar la fecha');
  assert.equal((await verificar(lic)).ok, false, 'la clave real no acepta licencias de la clave de prueba');
  assert.equal(extraer('hola'), null);
});

test('evaluar: activa el último día, vencida al siguiente', () => {
  const d = { id: 'L', n: 'x', p: 'PRO', t: 'DEMO7', x: '2026-12-10' };
  assert.equal(evaluar(d, '2026-12-10').modo, 'ACTIVA');
  assert.equal(evaluar(d, '2026-12-10').diasRestantes, 0);
  assert.equal(evaluar(d, '2026-12-11').modo, 'VENCIDA');
  assert.equal(evaluar({ ...d, t: 'VITALICIA', x: null }, '2040-01-01').modo, 'ACTIVA');
});

test('odontograma: marcar, alternar, borrar y pendientes', () => {
  let m = aplicar({}, '16', 'O', 'caries');
  m = aplicar(m, '16', 'M', 'caries');
  m = aplicar(m, '38', null, 'exodoncia');
  m = aplicar(m, '11', 'V', 'resina');
  assert.deepEqual(pendientes(m).map(x => `${x.diente}${x.sup}:${x.cond}`), ['16OM:caries', '38:exodoncia']);
  m = aplicar(m, '16', 'O', 'caries'); // tocar de nuevo quita la marca
  assert.deepEqual(m['16'].s, { M: 'caries' });
  m = aplicar(m, '38', null, 'borrar');
  assert.equal(m['38'], undefined);
  assert.match(svg(m, 'mixta'), /data-diente="55"/);
});
