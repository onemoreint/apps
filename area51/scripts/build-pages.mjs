#!/usr/bin/env node
/**
 * Compila el menú de Área 51 para GitHub Pages (repo onemoreint/apps),
 * en la carpeta app/ que se publica tal cual.
 *
 *   npm run build:pages
 *
 * Funciona en modo demostración: el menú sale de public/demo-data/menu.json
 * y los pedidos se abren en WhatsApp (no se guardan en una base de datos).
 */
import { execSync } from 'node:child_process';

const PUBLIC_URL = process.env.PUBLIC_URL ?? 'https://onemoreint.github.io/apps/area51/app/';
const base = new URL(PUBLIC_URL).pathname;
const env = { ...process.env, PUBLIC_URL, VITE_BASE: base, VITE_STATIC_HOSTING: '1', VITE_DEMO: '1' };
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env });

run('npx tsc -b');
run('npx vite build --outDir app --emptyOutDir');
run('node -e "require(\'fs\').writeFileSync(\'app/.nojekyll\', \'\')"');
console.log(`\nListo: app/ → ${PUBLIC_URL}`);
