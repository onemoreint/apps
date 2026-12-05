import test from 'node:test';
import assert from 'node:assert/strict';

// pacientes.js importa módulos del navegador; probamos solo las funciones puras con un import dinámico protegido.
globalThis.indexedDB ??= {};
const { leerCSV, filasAPacientes } = await import('../js/vistas/pacientes.js');

test('CSV de Excel con punto y coma, tildes y fechas dd/mm/aaaa', () => {
  const csv = '﻿Nombres;Apellidos;Cédula;Teléfono;Nacimiento\r\nAna María;"Pérez; López";123;3001234567;5/3/1990\r\n;sin nombre;9;;\r\n';
  const p = filasAPacientes(leerCSV(csv));
  assert.equal(p.length, 1);
  assert.deepEqual(p[0], { nombres: 'Ana María', apellidos: 'Pérez; López', documento: '123', telefono: '3001234567', correo: '', nacimiento: '1990-03-05' });
});

test('sin columna Nombres da un error claro', () => {
  assert.throws(() => filasAPacientes([['Correo'], ['a@b.co']]), /Nombres/);
});
