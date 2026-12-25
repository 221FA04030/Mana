import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Development only: the browser talks to one address, and /api goes on to the server.
const api = process.env.API_URL ?? 'http://localhost:4100';

/** Asks for the site's typeface along with the page, not once the styles and the first words are there. */
const preloadFont = {
  name: 'preload-font',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle }) {
      const font = Object.keys(bundle).find((file) =>
        /plus-jakarta-sans-latin-wght-normal.*\.woff2$/.test(file),
      );
      if (!font) throw new Error('The typeface to preload is not in the build.');
      const attrs = { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${font}`, crossorigin: true };
      return [{ tag: 'link', attrs, injectTo: 'head' }];
    },
  },
};

/** Changes far less often than our own code, so returning visitors keep it between releases. */
const vendor = {
  name: 'vendor',
  test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@tanstack)[\\/]/,
};

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFont],
  build: { rolldownOptions: { output: { codeSplitting: { groups: [vendor] } } } },
  server: { port: 5180, strictPort: true, proxy: { '/api': { target: api, ws: true } } },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
