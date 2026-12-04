import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { createCodevantumAiHandler, createTranscribeHandler } from './server/codevantumAi.mjs'

// Kodu (the Codevantum AI) answers at /api/ai/chat from the dev and preview
// servers. GROQ_API_KEY has no VITE_ prefix, so it never reaches the browser.
function codevantumAi(apiKey: string | undefined): Plugin {
  const handler = createCodevantumAiHandler({ getKey: () => apiKey })
  const transcribe = createTranscribeHandler({ getKey: () => apiKey })
  return {
    name: 'codevantum-ai',
    configureServer(server) {
      server.middlewares.use('/api/ai/chat', handler)
      server.middlewares.use('/api/ai/transcribe', transcribe)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/ai/chat', handler)
      server.middlewares.use('/api/ai/transcribe', transcribe)
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Backup AI when Groq's free quota runs out (server-side only).
  for (const k of ['GEMINI_API_KEY', 'GEMINI_MODEL', 'CEREBRAS_API_KEY', 'FIREBASE_SERVICE_ACCOUNT']) if (env[k]) process.env[k] = env[k]
  return {
    plugins: [
      react(),
      codevantumAi(env.GROQ_API_KEY || process.env.GROQ_API_KEY),
      // Installable app (PWA): opens full screen from the home screen and works
      // offline for what's already on the device (the app, the Library, voices,
      // fonts and pictures). The service worker also shows the reminders.
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['mivvi-favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Mivvi — aprende as tuas matérias',
          short_name: 'Mivvi',
          description: 'Aulas, exercícios e exames do teu ano, com um tutor de IA.',
          lang: 'pt-PT',
          start_url: '/dashboard',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#141414',
          background_color: '#141414',
          icons: [
            { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['**/mascot_sprites.png', '**/custom_mascot*.png', '**/logo.png', '**/blue_bear_mascot.png'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          importScripts: ['/push-handler.js'],
          runtimeCaching: [
            { urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com', handler: 'StaleWhileRevalidate', options: { cacheName: 'google-fonts-css' } },
            { urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com', handler: 'CacheFirst', options: { cacheName: 'gstatic', expiration: { maxEntries: 400, maxAgeSeconds: 31536000 }, cacheableResponse: { statuses: [0, 200] } } },
            { urlPattern: ({ url }) => url.hostname.endsWith('wikimedia.org'), handler: 'CacheFirst', options: { cacheName: 'wiki-images', expiration: { maxEntries: 200, maxAgeSeconds: 5184000 }, cacheableResponse: { statuses: [0, 200] } } },
          ],
        },
      }),
    ],
    build: {
      rollupOptions: {
        output: {
          // Libraries in their own files: when the app changes, phones keep them cached.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            mui: ['@mui/material', '@emotion/react', '@emotion/styled'],
            firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          },
        },
      },
    },
    server: {
      host: true,
      port: 3001,
      strictPort: true
    }
  }
})
