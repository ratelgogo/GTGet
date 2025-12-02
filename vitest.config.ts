import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vitest-tsconfig-paths';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
 coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
 exclude: ['src/**/*.d.ts', 'src/**/*.config.ts']
 },
    testTimeout: 30000
  },
  plugins: [tsconfigPaths()]
});
