import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Local development: /api wali requests backend (port 5000) par bhejo
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
})
