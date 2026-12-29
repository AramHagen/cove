import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/index.ts'],
      // Paths relative to the repo root, so tools can match them to files.
      reporter: ['text', ['lcov', { projectRoot: '../..' }]],
    },
  },
});
