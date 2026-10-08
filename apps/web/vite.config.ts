import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react() as any],
  envDir: resolve(import.meta.dirname, '../../'),
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src'),
      '@vishkaraa/types': resolve(import.meta.dirname, '../../packages/types/src/index.ts'),
      '@vishkaraa/shared': resolve(import.meta.dirname, '../../packages/shared/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Proxy API requests to the backend during development
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/tests/setup.ts'],
    css: true,
    testTimeout: 15000,
  },
});
