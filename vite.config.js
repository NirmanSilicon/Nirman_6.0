import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createAssistantApp } from './server/app.js';

function assistantDevMiddlewarePlugin(env) {
  const assistantApp = createAssistantApp(env);
  const attachMiddleware = (server) => {
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/api/')) {
        return assistantApp(req, res, next);
      }
      return next();
    });
  };
  return {
    name: 'farmsaathi-assistant-dev-middleware',
    configureServer(server) {
      attachMiddleware(server);
    },
    configurePreviewServer(server) {
      attachMiddleware(server);
    }
  };
}

// Use relative base './' or repository name via VITE_BASE_PATH for GitHub Pages compatibility
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const externalApiTarget = env.VITE_API_SERVER_URL?.trim();
  const proxyConfig = externalApiTarget
    ? {
        proxy: {
          '/api': {
            target: externalApiTarget,
            changeOrigin: true
          }
        }
      }
    : undefined;

  return {
    plugins: [react(), ...(externalApiTarget ? [] : [assistantDevMiddlewarePlugin(env)])],
    base: env.VITE_BASE_PATH || './',
    server: proxyConfig,
    preview: proxyConfig,
    build: {
      outDir: 'dist',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom', 'react-router-dom'],
            icons: ['lucide-react']
          }
        }
      }
    }
  };
});
