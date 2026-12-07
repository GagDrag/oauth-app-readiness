import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so tests run in plain Node, without the Workers runtime.
export default defineConfig({
  test: {
    include: [
      'shared/**/*.test.ts',
      'agent/**/*.test.ts',
      'data/**/*.test.ts',
      'worker/**/*.test.ts',
      'eval/**/*.test.ts',
      'web/**/*.test.ts',
      'fn/**/*.test.ts',
      'scripts/**/*.test.ts',
    ],
  },
});
