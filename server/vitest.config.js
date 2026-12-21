import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { globalSetup: './test/mongo.js', include: ['src/**/*.test.js'], hookTimeout: 30_000 },
});
