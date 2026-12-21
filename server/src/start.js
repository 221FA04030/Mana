import mongoose from 'mongoose';
import { createApp } from './app.js';

/** Listens until the process is told to stop, then finishes open requests and disconnects. */
export function start(config, onStop = () => {}) {
  const server = createApp(config).listen(config.port, (err) => {
    if (err) throw err;
    console.log(`Mana Tenali API on http://localhost:${config.port}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close(async () => {
        await mongoose.disconnect();
        await onStop();
        process.exit(0);
      });
      server.closeIdleConnections();
    });
  }
  return server;
}
