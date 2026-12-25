import mongoose from 'mongoose';
import { createApp } from './app.js';
import { resumeAnnouncements } from './modules/announcements/announcements.service.js';
import { createBroadcaster } from './modules/notifications/broadcaster.js';
import { markOldNews } from './modules/notifications/publish.js';
import { createPush } from './modules/notifications/push.js';
import { createRealtime } from './modules/notifications/realtime.js';

/** News left from before the last stop goes on. A problem here must not keep the site itself from starting. */
async function startNews(broadcaster) {
  try {
    await markOldNews();
    await resumeAnnouncements();
  } catch (err) {
    console.error('Old news not looked at:', err);
  }
  await broadcaster.start();
}

/** Listens until the process is told to stop, then finishes open requests and disconnects. */
export function start(config, onStop = () => {}) {
  const server = createApp(config).listen(config.port, (err) => {
    if (err) throw err;
    console.log(`Mana Tenali API on http://localhost:${config.port}`);
  });
  const realtime = createRealtime(server, config);
  const push = createPush(config.firebase);
  if (push) push.check();
  else console.log('Push notifications: off, no Firebase service account is set');
  const broadcaster = createBroadcaster({ push, emit: realtime.emit });
  startNews(broadcaster);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      const stopped = broadcaster.stop();
      realtime.close(); // open connections would keep the server from closing
      server.close(async () => {
        await stopped;
        await mongoose.disconnect();
        await onStop();
        process.exit(0);
      });
      server.closeIdleConnections();
    });
  }
  return server;
}
