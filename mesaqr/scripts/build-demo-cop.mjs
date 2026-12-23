#!/usr/bin/env node
/**
 * Demo comercial en pesos colombianos → ../mesaqr-demo (no toca app/, el menú real en USD).
 *
 *   node scripts/build-demo-cop.mjs
 *
 * Negocio ficticio «Chamos Burguer» (La Estrella, Antioquia). Parte de los platos del menú
 * de demostración y les pone los precios de ejemplo en pesos de la tabla PRICES.
 * El logo y los íconos viven en ../mesaqr-demo/brand y ../mesaqr-demo/icons.
 */
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PRICES = {
  'Hamburguesa Clásica': 22000,
  'Hamburguesa con Queso': 23500,
  'Hamburguesa con Queso y Tocineta': 25000,
  'Hamburguesa con Queso, Tocineta y Huevo': 26500,
  'Pepito Clásico': 30000,
  'Pepito con Queso': 32000,
  'Pepito con Queso y Tocineta': 34000,
  'Pepito con Queso, Tocineta y Huevo': 36000,
  'Ternerito Clásico': 14000,
  'Ternerito de la Casa': 18000,
  'Polaco Clásico': 14000,
  'Polaco de la Casa': 18000,
  'Salchipapa Clásica': 20000,
  'Salchipapa de la Casa': 28000,
  'Shawarma Clásico': 22000,
  'Shawarma de la Casa (Falafel)': 26000,
  'Club House Doble Pollo': 28000,
  'Club House Doble Carne': 30000,
  'Club House Mixto': 32000,
  'Club House Triple': 36000,
  'Club House de la Casa': 38000,
  'Granjero 15 cm': 18000,
  'Granjero 35 cm': 32000,
  'Ensalada César de Pollo': 22000,
  'Ensalada César de Carne': 24000,
  'Ensalada César Mixta': 24000,
  'Ensalada César de Pollo Crispy': 26000,
  'Papas Fritas + 2 Salsas': 9000,
  'Papas con Tocineta y Queso': 14000,
  'Nuggets de Pollo con Papas': 17000,
  'Tenders de Pollo con Papas': 18000,
  'Hamburguesa de Carne con Queso': 13000,
};
const EXTRA = (usd) => (usd > 0 ? (usd >= 2.5 ? 5000 : 4000) : 0);

const root = fileURLToPath(new URL('..', import.meta.url));
const demo = join(root, '../mesaqr-demo');
const menu = JSON.parse(readFileSync(join(root, 'app/demo-data/menu.json'), 'utf8'));
Object.assign(menu.business, {
  name: 'Chamos Burguer',
  assistant_name: 'El Chamo',
  address: 'La Estrella, Antioquia',
  description: 'Hamburguesas y comida rápida en La Estrella. Negocio de ejemplo.',
  logo_url: '/brand/chamos-logo.webp',
  currency: 'COP',
  show_bs: false,
  whatsapp: '+573126387467',
  payment_methods: ['Efectivo', 'Nequi', 'Transferencia', 'Tarjeta'],
});
for (const p of menu.products) {
  if (!PRICES[p.name]) throw new Error(`Falta el precio de ${p.name}`);
  p.price_usd = PRICES[p.name];
  p.compare_at_price_usd = null;
  p.description = p.description?.replace('Pan Whopper', 'Pan con ajonjolí') ?? p.description;
}
for (const g of menu.option_groups) for (const o of g.options) o.price_delta_usd = EXTRA(o.price_delta_usd);

const out = mkdtempSync(join(tmpdir(), 'mesaqr-demo-'));
execSync(`npx tsc -b && npx vite build --outDir "${out}" --emptyOutDir`, {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, VITE_BASE: '/apps/mesaqr-demo/', PUBLIC_URL: 'https://onemoreint.github.io/apps/mesaqr-demo/', VITE_STATIC_HOSTING: '1', VITE_DEMO: '1', VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
});
rmSync(join(demo, 'assets'), { recursive: true });
cpSync(join(out, 'assets'), join(demo, 'assets'), { recursive: true });
writeFileSync(join(demo, 'demo-data/menu.json'), JSON.stringify(menu));

// El index.html de la demo tiene su propia franja comercial: solo se actualizan los archivos enlazados.
const files = readdirSync(join(out, 'assets'));
const built = readFileSync(join(out, 'index.html'), 'utf8');
const js = files.find((f) => /^index-.*\.js$/.test(f) && built.includes(f));
const css = files.find((f) => /^index-.*\.css$/.test(f) && built.includes(f));
const html = readFileSync(join(demo, 'index.html'), 'utf8')
  .replace(/assets\/index-[\w-]+\.js/, `assets/${js}`)
  .replace(/assets\/index-[\w-]+\.css/, `assets/${css}`);
writeFileSync(join(demo, 'index.html'), html);
rmSync(out, { recursive: true });
console.log('Listo: ../mesaqr-demo en pesos');
