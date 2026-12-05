// Base de datos local (IndexedDB). Todo vive en el dispositivo; nada sale a internet.

const NOMBRE = 'sonrisa-smart', VERSION = 1;
export const COLECCIONES = ['pacientes', 'citas', 'evoluciones', 'presupuestos', 'pagos', 'documentos', 'tratamientos', 'profesionales', 'consultorios', 'plantillas'];

let db = null;
let guardia = () => {};

/** La licencia registra aquí la regla que decide si se puede escribir. */
export const ponerGuardia = fn => { guardia = fn; };

export function abrir() {
  if (db) return Promise.resolve(db);
  return new Promise((res, rej) => {
    const r = indexedDB.open(NOMBRE, VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const c of COLECCIONES) if (!d.objectStoreNames.contains(c)) d.createObjectStore(c, { keyPath: 'id' });
      if (!d.objectStoreNames.contains('config')) d.createObjectStore('config');
    };
    r.onsuccess = () => { db = r.result; res(db); };
    r.onerror = () => rej(r.error);
  });
}

/** Ejecuta `fn` dentro de una transacción y espera a que termine. */
const tx = (store, modo, fn) => abrir().then(d => new Promise((res, rej) => {
  const t = d.transaction(store, modo);
  fn(t.objectStore(store));
  t.oncomplete = () => res();
  t.onerror = () => rej(t.error);
}));

const pedir = req => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

export async function todos(coleccion) {
  const d = await abrir();
  return pedir(d.transaction(coleccion).objectStore(coleccion).getAll());
}

export async function uno(coleccion, id) {
  const d = await abrir();
  return pedir(d.transaction(coleccion).objectStore(coleccion).get(id));
}

export async function guardar(coleccion, obj) {
  guardia(coleccion);
  const ahora = new Date().toISOString();
  const registro = { ...obj, creado: obj.creado || ahora, actualizado: ahora };
  await tx(coleccion, 'readwrite', s => s.put(registro));
  return registro;
}

export async function borrar(coleccion, id) {
  guardia(coleccion);
  await tx(coleccion, 'readwrite', s => s.delete(id));
}

export async function leerConfig(clave, porDefecto = null) {
  const d = await abrir();
  const v = await pedir(d.transaction('config').objectStore('config').get(clave));
  return v === undefined ? porDefecto : v;
}

export async function escribirConfig(clave, valor) {
  await tx('config', 'readwrite', s => s.put(valor, clave));
}

/** Copia completa: todas las colecciones más la configuración de la clínica. */
export async function exportarTodo() {
  const salida = { app: 'sonrisa-smart', version: 1, fecha: new Date().toISOString(), datos: {} };
  for (const c of COLECCIONES) salida.datos[c] = await todos(c);
  salida.clinica = await leerConfig('clinica', {});
  return salida;
}

/** Restaura una copia: reemplaza los datos actuales (no toca la licencia). */
export async function importarTodo(copia) {
  if (copia?.app !== 'sonrisa-smart' || !copia.datos) throw new Error('Ese archivo no es una copia de SONRISA SMART.');
  guardia('restaurar');
  const d = await abrir();
  await new Promise((res, rej) => {
    const t = d.transaction(COLECCIONES, 'readwrite');
    for (const c of COLECCIONES) {
      const s = t.objectStore(c);
      s.clear();
      for (const r of copia.datos[c] || []) s.put(r);
    }
    t.oncomplete = res; t.onerror = () => rej(t.error);
  });
  if (copia.clinica) await escribirConfig('clinica', copia.clinica);
}
