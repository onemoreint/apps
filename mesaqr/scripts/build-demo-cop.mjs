#!/usr/bin/env node
/**
 * Demo comercial en pesos colombianos → ../mesaqr-demo (no toca app/, el menú real en USD).
 *
 *   node scripts/build-demo-cop.mjs
 *
 * Parte del menú de demostración en USD y lo pasa a pesos con una sola referencia:
 * la hamburguesa con queso y tocineta ($8.50) queda en REF_COP. Todo se redondea a $500.
 */
import { execSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REF_USD = 8.5;
const REF_COP = 25000;
const cop = (usd) => (usd == null ? usd : Math.round((usd * REF_COP) / REF_USD / 500) * 500);

const root = fileURLToPath(new URL('..', import.meta.url));
const demo = join(root, '../mesaqr-demo');
const menu = JSON.parse(readFileSync(join(root, 'app/demo-data/menu.json'), 'utf8'));
Object.assign(menu.business, {
  currency: 'COP',
  show_bs: false,
  whatsapp: '+573126387467',
  payment_methods: ['Efectivo', 'Nequi', 'Transferencia', 'Tarjeta'],
});
for (const p of menu.products) {
  p.price_usd = cop(p.price_usd);
  p.compare_at_price_usd = cop(p.compare_at_price_usd);
}
for (const g of menu.option_groups) for (const o of g.options) o.price_delta_usd = cop(o.price_delta_usd);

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
