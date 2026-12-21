import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../../utils/AppError.js';
import { isAdmin } from '../../utils/owner.js';
import { User } from '../users/user.model.js';
import { Session } from './session.model.js';

const LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
/** "Remember me" left unticked: the cookie goes when the browser closes, and the session within half a day. */
const SHORT_LIFETIME_MS = 12 * 60 * 60 * 1000;
const hash = (token) => createHash('sha256').update(token).digest('hex');

/** The __Host- prefix makes browsers insist on https and this exact host; plain http needs a plain name. */
const cookieName = (isProduction) => (isProduction ? '__Host-mana' : 'mana');
const cookieOptions = (isProduction) => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/',
});

function readCookie(req, name) {
  const pairs = (req.headers.cookie ?? '').split(';').map((pair) => pair.trim());
  return pairs.find((pair) => pair.startsWith(`${name}=`))?.slice(name.length + 1);
}

export function createSessions({ isProduction }) {
  const name = cookieName(isProduction);
  const options = cookieOptions(isProduction);

  return {
    async start(res, userId, { remember = true } = {}) {
      const token = randomBytes(32).toString('base64url');
      const lifetime = remember ? LIFETIME_MS : SHORT_LIFETIME_MS;
      await Session.create({ tokenHash: hash(token), userId, expiresAt: new Date(Date.now() + lifetime) });
      res.cookie(name, token, remember ? { ...options, maxAge: lifetime } : options);
    },

    async end(req, res) {
      if (req.session) await Session.deleteOne({ _id: req.session._id });
      res.clearCookie(name, options);
    },

    /** Middleware: sets req.user and req.session when the cookie names a live session. */
    async load(req, _res, next) {
      const token = readCookie(req, name);
      if (token) {
        // The expiry is checked here too: MongoDB's own clean-up runs only once a minute.
        const session = await Session.findOne({
          tokenHash: hash(token),
          expiresAt: { $gt: new Date() },
        }).lean();
        const user = session && (await User.findById(session.userId));
        if (user) Object.assign(req, { user, session });
      }
      next();
    },
  };
}

export const endAllSessions = (userId) => Session.deleteMany({ userId });

export function requireUser(req, _res, next) {
  if (!req.user) throw AppError.signedOut();
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) throw AppError.signedOut();
  if (!isAdmin(req.user)) throw AppError.forbidden();
  next();
}
