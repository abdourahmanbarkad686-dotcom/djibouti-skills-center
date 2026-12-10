import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    exclude: ['node_modules', 'dist'],
    // Run test files sequentially to avoid DB conflicts
    fileParallelism: false,
    // Each test gets 15s max — auth bcrypt hashing is slow
    testTimeout: 15_000,
    hookTimeout: 30_000,
    setupFiles: ['./src/test/setup.ts'],
  },
});