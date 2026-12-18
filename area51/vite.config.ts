/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

// Subcarpeta de publicación: '/' (dominio propio) o '/area51/' (GitHub Pages).
const base = process.env.VITE_BASE ?? '/';
// URL pública completa (vista previa al compartir el enlace por WhatsApp/redes).
const publicUrl = process.env.PUBLIC_URL ?? base;

export default defineConfig({
  base,
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    { name: 'public-url', transformIndexHtml: (html) => html.replaceAll('__PUBLIC_URL__', publicUrl) },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['favicon.png', 'icons/apple-touch-icon.png', 'brand/area51-logo.webp'],
      manifest: {
        name: 'Área 51 Fast Food · Menú',
        short_name: 'Área 51',
        description: 'El pana de las hamburguesas. Pide por WhatsApp.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#040a07',
        theme_color: '#040a07',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        // El chunk del panel admin no se precachea: el cliente nunca lo descarga.
        globIgnores: ['**/admin*.js', '**/AdminApp*.js', '**/ProductModel*.js', '**/models/**', '**/demo/**'],
        runtimeCaching: [
          {
            // Fotos del menú (Storage de Supabase e imágenes demo locales)
            urlPattern: ({ url }) =>
              url.hostname === 'images.unsplash.com' ||
              url.pathname.includes('/demo/') ||
              url.pathname.includes('/productos/') ||
              url.pathname.includes('/storage/v1/object/public/'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'menu-images',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        // El panel (y sus librerías) ya se separa por la carga diferida de /dashboard.
        // Aquí solo se le pone el prefijo "admin-" para excluirlo del precache del cliente.
        chunkFileNames(chunk) {
          const ids = chunk.moduleIds ?? [];
          const adminOnly =
            ids.length > 0 &&
            ids.every((id) => /\/src\/features\/admin\/|node_modules\/(@supabase|qrcode|pngjs|dijkstrajs|tslib|iceberg-js)/.test(id));
          return adminOnly ? 'assets/admin-[name]-[hash].js' : 'assets/[name]-[hash].js';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    testTimeout: 30000,
  },
});
