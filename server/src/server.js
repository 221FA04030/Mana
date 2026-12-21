import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const env = loadEnv();
const server = createApp().listen(env.PORT, (err) => {
  if (err) throw err;
  console.log(`Mana Tenali API on http://localhost:${env.PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
