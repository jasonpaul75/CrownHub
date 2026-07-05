import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024, // 10MB for large assets (e.g. user-bg.png)
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/],
        // Avoid NetworkFirst runtime routes for /station/* — they can throw Workbox "no-response"
        // when the cache is cold and the handler rejects, breaking the judging link after deploy.
      },
      manifest: {
        name: 'Crown Hub',
        short_name: 'Crown Hub',
        theme_color: '#1a1428',
        background_color: '#1a1428',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
