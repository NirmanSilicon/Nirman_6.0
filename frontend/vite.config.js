import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Proxy API calls to the FastAPI backend during development.
    // This avoids CORS issues when running both on the same machine.
    proxy: {
      '/api': {
        target: 'http://localhost:8001',
        changeOrigin: true,
        secure: false,
      },
      '/factory': { target: 'http://localhost:8001', changeOrigin: true },
      '/energy':  { target: 'http://localhost:8001', changeOrigin: true },
      '/agents':  { target: 'http://localhost:8001', changeOrigin: true },
      '/schedules': { target: 'http://localhost:8001', changeOrigin: true },
      '/battery': { target: 'http://localhost:8001', changeOrigin: true },
      '/analytics': { target: 'http://localhost:8001', changeOrigin: true },
      '/alerts':  { target: 'http://localhost:8001', changeOrigin: true },
      '/ws': {
        target: 'ws://localhost:8001',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
