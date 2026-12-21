import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { sampleApi } from './dev/sampleApi.js';

export default defineConfig(({ mode }) => ({
  // `npm run dev:sample` answers the API with marked sample data. It is a dev-server plugin only:
  // nothing from dev/ can reach a build.
  plugins: [react(), tailwindcss(), mode === 'sample' && sampleApi()],
  server: {
    port: 5180,
    strictPort: true,
    proxy: mode === 'sample' ? undefined : { '/api': 'http://localhost:4100' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
}));
