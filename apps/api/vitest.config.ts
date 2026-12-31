import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup.ts'],
    // Starting MongoDB the first time downloads it.
    hookTimeout: 120_000,
    coverage: {
      include: ['src/**/*.ts'],
      // index.ts and scripts/ only connect and start things; the tests cover
      // what they call.
      exclude: ['src/**/*.test.ts', 'src/index.ts', 'src/scripts/**'],
      // Paths relative to the repo root, so tools can match them to files.
      reporter: ['text', ['lcov', { projectRoot: '../..' }]],
    },
  },
});
