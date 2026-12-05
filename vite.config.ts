import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';

// Set BASE_PATH=/repo-name/ when deploying to a sub-path (e.g. GitHub Pages).
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'CT Anatomy Atlas',
        short_name: 'CT Atlas',
        description: 'Cross-sectional CT anatomy atlas for students (education only, not for diagnosis).',
        theme_color: '#09090b',
        background_color: '#000000',
        display: 'standalone',
        orientation: 'any',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // app shell is precached; case data is cached at runtime the first time it is opened
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}', 'datasets/**/*.json'],
        globIgnores: ['**/computeWorker-*.js'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/datasets/') && /\.(nii|gz|dcm)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'ct-atlas-volumes', expiration: { maxEntries: 60 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/datasets/') && url.pathname.endsWith('.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'ct-atlas-manifests' },
          },
        ],
      },
    }),
  ],
  worker: { format: 'es' },
  build: { chunkSizeWarningLimit: 4000, target: 'es2022' },

});
