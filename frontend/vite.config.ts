import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import mkcert from 'vite-plugin-mkcert';
import { defineConfig } from 'vitest/config';

/**
 * Prevents noisy Vite proxy ECONNREFUSED logs and HTTP 502 console errors
 * when running the frontend solo without the FastAPI server on 127.0.0.1:8000.
 */
function silentHealthFallbackPlugin(): Plugin {
  return {
    name: 'ishilens-silent-health-fallback',
    configureServer(server) {
      server.middlewares.use('/api/health', async (_req, res, next) => {
        try {
          const upstream = await fetch('http://127.0.0.1:8000/health', {
            signal: AbortSignal.timeout(400),
          });
          if (upstream.ok) {
            return next();
          }
        } catch {
          // FastAPI server is offline; fall through to clean offline JSON sentinel
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ status: 'offline' }));
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    silentHealthFallbackPlugin(),
    ...(mode === 'https' ? [mkcert()] : []),
  ],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
}));
