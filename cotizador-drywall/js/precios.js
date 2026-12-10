// Tabla de precios de referencia — mano de obra de drywall en Colombia (COP).
// Solo datos: nada de pantalla ni de cálculo. El motor (motor.js) los usa.
//
// Procedencia: guía "Tabla de cobro por m² en Colombia — Drywall" (cita OneEstimate, julio 2026).
// Son valores comerciales de referencia SIN VERIFICAR: cada contratista debe ajustarlos.
// El campo `procedencia` usa la misma clasificación que OBRAIA (official, technical,
// commercial, ai_estimate, user_input, professional_verified).

export const FUENTE = {
  id: 'guia-drywall-co-2026-07',
  procedencia: 'commercial',
  verificado: false,
  fecha: '2026-07',
  nota: 'Guía "Tabla de cobro por m² en Colombia — Drywall" (cita OneEstimate, julio 2026). Valores de referencia sin verificar.',
};

// Cuadrilla de referencia para los rendimientos: 1 oficial + 1 ayudante.
export const CUADRILLA = '1 oficial + 1 ayudante';

// El muro estándar de 2 caras ($22.000 – $30.000/m²) es la base que compara las ciudades.
export const MURO_BASE = { min: 22000, max: 30000 };

// Muro 2 caras por ciudad (COP/m²). La guía indica aplicar la misma proporción
// a cielo raso y acabados; el motor la aplica a todas las partidas.
export const CIUDADES = [
  { id: 'general', nombre: 'Tabla general (sin ajuste por ciudad)', min: 22000, prom: 26000, max: 30000 },
  { id: 'bogota', nombre: 'Bogotá', min: 22000, prom: 27000, max: 35000 },
  { id: 'medellin', nombre: 'Medellín y Valle de Aburrá', min: 20000, prom: 25000, max: 32000 },
  { id: 'cartagena', nombre: 'Cartagena', min: 20000, prom: 25000, max: 33000 },
  { id: 'barranquilla', nombre: 'Barranquilla', min: 19000, prom: 24000, max: 31000 },
  { id: 'cali', nombre: 'Cali', min: 18000, prom: 23000, max: 30000 },
  { id: 'bucaramanga', nombre: 'Bucaramanga', min: 17000, prom: 22000, max: 28000 },
  { id: 'pereira', nombre: 'Pereira', min: 16000, prom: 21000, max: 27000 },
  { id: 'manizales', nombre: 'Manizales', min: 15000, prom: 20000, max: 26000 },
  { id: 'cucuta', nombre: 'Cúcuta', min: 14000, prom: 18000, max: 24000 },
  { id: 'intermedia', nombre: 'Ciudad intermedia / municipio', min: 13000, prom: 17000, max: 22000 },
];

// Catálogo de partidas. `rinde` = m²/día de la cuadrilla [mín, máx]; null si la guía no da número.
export const CATALOGO = [
  // Muros y divisiones (COP/m², se mide largo × alto una sola vez)
  { id: 'muro-1-cara', grupo: 'muro', nombre: 'Muro 1 cara (revestimiento)', incluye: 'Estructura + 1 placa', unidad: 'm²', min: 18000, max: 24000, rinde: [20, 30], caras: 1 },
  { id: 'muro-2-caras', grupo: 'muro', nombre: 'Muro estándar 2 caras', incluye: 'Estructura + 1 placa por cara', unidad: 'm²', min: 22000, max: 30000, rinde: [15, 25], caras: 2 },
  { id: 'muro-rh', grupo: 'muro', nombre: 'Muro en placa RH (baños, cocinas)', incluye: 'Muro 2 caras con placa verde resistente a la humedad', unidad: 'm²', min: 24000, max: 36000, rinde: [15, 25], caras: 2 },
  { id: 'muro-doble-placa', grupo: 'muro', nombre: 'Muro doble placa (acústico)', incluye: 'Estructura + 2 placas por cara', unidad: 'm²', min: 28000, max: 38000, rinde: [12, 18], caras: 2 },
  { id: 'fachada-liviana', grupo: 'muro', nombre: 'Fachada liviana exterior', incluye: 'Estructura + placa cementicia o RH', unidad: 'm²', min: 35000, max: 50000, rinde: [10, 18], caras: 1 },
  { id: 'muro-diseno', grupo: 'muro', nombre: 'Muro con curvas, nichos o diseño', incluye: 'Muro con trazado especial (2 a 3 veces el recto)', unidad: 'm²', min: 44000, max: 90000, rinde: null, caras: 2 },

  // Cielo raso (COP/m², se mide largo × ancho del espacio)
  { id: 'cielo-plano', grupo: 'cielo', nombre: 'Cielo raso plano', incluye: 'Estructura suspendida + 1 placa', unidad: 'm²', min: 25000, max: 35000, rinde: [18, 28], caras: 1 },
  { id: 'cielo-rh', grupo: 'cielo', nombre: 'Cielo raso plano en placa RH (baños, cocinas, balcones)', incluye: 'Cielo plano con placa verde resistente a la humedad', unidad: 'm²', min: 27500, max: 42000, rinde: [18, 28], caras: 1 },
  { id: 'cielo-diseno', grupo: 'cielo', nombre: 'Cielo raso con diseño', incluye: 'Desniveles, curvas, cajones de luz', unidad: 'm²', min: 40000, max: 65000, rinde: [8, 15], caras: 1 },

  // Elementos especiales (COP por metro lineal)
  { id: 'cenefa', grupo: 'especial', nombre: 'Cenefa perimetral', incluye: 'Estructura + placa para luz indirecta', unidad: 'ml', min: 18000, max: 35000, rinde: null },
  { id: 'desnivel', grupo: 'especial', nombre: 'Desnivel (escalón) en cielo raso', incluye: 'Cambio de nivel en cielo raso', unidad: 'ml', min: 30000, max: 55000, rinde: null },
  { id: 'nicho', grupo: 'especial', nombre: 'Nicho decorativo', incluye: 'Estructura + placa, según tamaño', unidad: 'ml', min: 40000, max: 80000, rinde: null },
  { id: 'curva-especial', grupo: 'especial', nombre: 'Curvas o diseños especiales', incluye: 'Trazado, corte y curvatura de placa', unidad: 'ml', min: 60000, max: 120000, rinde: null },

  // Pintura y texturas (COP por m² de superficie trabajada)
  { id: 'pintura-vinilo', grupo: 'pintura', nombre: 'Pintura vinilo 2 manos', incluye: 'Sobre masilla o estuco', unidad: 'm²', min: 7000, max: 15000, rinde: null },
  { id: 'estuco-pintura', grupo: 'pintura', nombre: 'Estuco + pintura (3 manos)', incluye: 'Estuco y pintura', unidad: 'm²', min: 17500, max: 22000, rinde: null },
  { id: 'graniplast', grupo: 'pintura', nombre: 'Graniplast o texturizado', incluye: 'Acabado texturizado', unidad: 'm²', min: 14000, max: 18500, rinde: null },
];

export const GRUPOS = {
  muro: 'Muros y divisiones',
  cielo: 'Cielo raso',
  especial: 'Elementos especiales',
  pintura: 'Pintura y texturas',
};

// Encintado + masillado + lijado (listo para pintar): porcentaje sobre el montaje.
export const MASILLADO = { min: 0.20, max: 0.35, defecto: 0.25 };

// Factores que suben el precio (sobre el subtotal de mano de obra).
// No se incluyen "ubicación" (ya la cubre la ciudad) ni "tipo de acabado" (ya son partidas).
export const FACTORES = [
  { id: 'complejidad', nombre: 'Complejidad del diseño', detalle: 'Curvas, desniveles, luces, nichos. No lo marque si ya eligió partidas "con diseño".', min: 0.10, max: 0.30 },
  { id: 'altura', nombre: 'Altura del espacio', detalle: 'Más de 2,60 m de alto', min: 0.05, max: 0.15 },
  { id: 'urgencia', nombre: 'Entrega urgente', detalle: 'Plazo más corto de lo normal', min: 0.05, max: 0.10 },
  { id: 'acceso', nombre: 'Acceso y logística', detalle: 'Pisos altos, sin ascensor, difícil acceso', min: 0.05, max: 0.15 },
];
