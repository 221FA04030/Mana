import { sampleHome } from './sampleHome.js';

/** Dev server only: answers GET /api/v1/home with sample data, chosen locality first. */
export function sampleApi() {
  return {
    name: 'mana-sample-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/v1/home', (req, res) => {
        const locality = new URL(req.url, 'http://localhost').searchParams.get('locality');
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ data: sampleHome(locality), meta: { sample: true } }));
      });
    },
  };
}
