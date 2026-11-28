import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // PWA: website ko phone par "app" ki tarah install karne ke liye
    VitePWA({
      registerType: 'autoUpdate', // naya code deploy hote hi app khud update
      includeAssets: ['favicon.ico', 'favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'EventCount - Event Registration',
        short_name: 'EventCount', // home screen par icon ke neeche yahi naam
        description: 'Event registration aur QR check-in',
        start_url: '/',
        display: 'standalone', // browser ki address bar nahi dikhegi
        orientation: 'portrait',
        theme_color: '#222b32', // logo ka background rang
        background_color: '#222b32', // app khulte waqt splash screen ka rang
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          // maskable: Android gol/squircle icon mein bhi logo theek dikhe
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // /api wali requests kabhi cache se nahi, hamesha server se aayengi
        navigateFallbackDenylist: [/^\/api/],
      },
    }),
  ],
  server: {
    // Local development: /api wali requests backend (port 5000) par bhejo
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
