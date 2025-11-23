import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: true,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@cosmic-explorer/shared': resolve(__dirname, '../../packages/shared/src'),
      '@cosmic-explorer/types': resolve(__dirname, '../../packages/types/src'),
    },
  },
});
