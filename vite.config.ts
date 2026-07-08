import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'Bay Area Transit',
        short_name: 'BA Transit',
        description: 'Personal live transit tracker for Caltrain, BART, VTA, and Muni',
        theme_color: '#0b3d91',
        background_color: '#0b1220',
        display: 'standalone',
        start_url: '/',
        // SVG placeholder — swap in real 192/512 PNGs for best iOS results
        // (see README "App icon"). SVG icons work in the manifest on modern
        // browsers and are enough to get a home-screen install working.
        icons: [
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
          {
            src: 'icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Cache the static stop catalog so the app opens offline.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json}'],
        runtimeCaching: [
          {
            urlPattern: /\/api\/.*/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'transit-api',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 50, maxAgeSeconds: 60 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
  },
})
