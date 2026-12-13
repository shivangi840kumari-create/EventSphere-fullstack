import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/env.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false, // test files share one MongoDB database
    pool: 'forks',
  },
});
