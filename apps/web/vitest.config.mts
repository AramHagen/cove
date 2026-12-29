import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['node_modules/**', '.next/**', 'e2e/**'],
    coverage: {
      include: ['{app,components,hooks,lib,store}/**/*.{ts,tsx}'],
      exclude: ['**/*.test.{ts,tsx}'],
      // Paths relative to the repo root, so tools can match them to files.
      reporter: ['text', ['lcov', { projectRoot: '../..' }]],
    },
  },
});
