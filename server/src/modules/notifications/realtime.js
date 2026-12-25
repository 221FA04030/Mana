import { Server } from 'socket.io';
import { createSessions } from '../auth/sessions.js';

/** Under /api, so that Vercel passes it on to this server like everything else, with the sign-in cookie. */
const PATH = '/api/socket.io';
const roomOf = (userId) => `user:${userId}`;

/**
 * Tells people who have the app open that there is news. It only says so: the notifications themselves are in the
 * database, and the app reads them again whenever it connects. Vercel, which serves the website when
 * this server does not, does not pass WebSockets on: there the connection stays with long polling, and elsewhere it
 * moves up to a WebSocket by itself.
 */
export function createRealtime(server, config) {
  const sessions = createSessions(config);
  const io = new Server(server, {
    path: PATH,
    addTrailingSlash: false,
    serveClient: false,
    maxHttpBufferSize: 10_000, // people only listen
    allowUpgrades: !config.isProduction || Boolean(config.siteDir),
    pingInterval: 50_000, // under the 100 seconds after which proxies close a quiet request
    pingTimeout: 30_000,
    allowRequest: ({ headers: { origin } }, answer) => answer(null, !origin || origin === config.appOrigin),
  });
  io.use(async (socket, next) => {
    try {
      await sessions.load(socket.request, null, () => {});
      const { user } = socket.request;
      if (!user) return next(new Error('signed_out'));
      socket.join(roomOf(user._id));
      return next();
    } catch (err) {
      return next(err);
    }
  });
  return {
    emit(userIds, news) {
      if (userIds.length) io.to(userIds.map(roomOf)).emit('news', news);
    },
    /** Lets go of everyone, so that the server can close. They connect again by themselves. */
    close: () => io.engine.close(),
  };
}
