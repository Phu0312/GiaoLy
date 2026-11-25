/// <reference types="vitest" />
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

function localAiApiMiddleware(): Plugin {
  return {
    name: 'local-ai-api-middleware',
    configureServer(server) {
      const loadedFromEnvFiles = new Set<string>();

      const syncServerEnv = () => {
        const env = loadEnv(server.config.mode, process.cwd(), '');
        for (const existingKey of Array.from(loadedFromEnvFiles)) {
          if (!(existingKey in env)) {
            delete process.env[existingKey];
            loadedFromEnvFiles.delete(existingKey);
          }
        }
        for (const [key, val] of Object.entries(env)) {
          if (key.startsWith('VITE_')) continue;
          if (
            process.env[key] === undefined ||
            process.env[key] === '' ||
            loadedFromEnvFiles.has(key)
          ) {
            process.env[key] = val;
            loadedFromEnvFiles.add(key);
          }
        }
      };

      syncServerEnv();

      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        const routeMap: Record<string, string> = {
          '/api/ai/extract': '/api/ai/extract.ts',
          '/api/ai/compare-ocr': '/api/ai/compare-ocr.ts',
          '/api/ai/generate': '/api/ai/generate.ts',
          '/api/ai/regenerate': '/api/ai/regenerate.ts',
          '/api/catechism/library': '/api/catechism/library.ts',
        };

        const targetModule = routeMap[pathname];
        if (!targetModule) {
          next();
          return;
        }

        syncServerEnv();

        try {
          const mod = await server.ssrLoadModule(targetModule);
          const handler = mod.default;
          if (typeof handler === 'function') {
            await handler(req, res);
            return;
          }
          next();
        } catch (err) {
          console.error('[vite-dev-api] error loading route:', pathname, err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              code: 'DEV_SERVER_ERROR',
              error: 'Không thể chạy AI endpoint cục bộ trên máy phát triển.',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localAiApiMiddleware()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('three') || id.includes('@react-three')) return 'three';
            if (id.includes('pdfjs-dist')) return 'pdfjs';
            if (id.includes('tesseract.js')) return 'tesseract';
            if (id.includes('xlsx')) return 'xlsx';
            if (id.includes('framer-motion') || id.includes('canvas-confetti')) return 'motion';
            return 'vendor';
          }
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 15000,
  },
});
