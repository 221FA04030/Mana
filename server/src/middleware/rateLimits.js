import { rateLimit } from 'express-rate-limit';
import { AppError } from '../utils/AppError.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const limiter = (options) =>
  rateLimit({
    windowMs: FIFTEEN_MINUTES,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'too_many', 'Too many tries. Please wait a few minutes and try again.')),
    ...options,
  });

/** Counts live in this process: with more than one server instance, move them to a shared store. */
export function createRateLimits() {
  return {
    /** Only stops floods: mobile networks put hundreds of people behind one address. */
    all: limiter({ limit: 6000 }),
    /** Signing in and up, per address. One account's wrong passwords are counted separately below. */
    auth: limiter({ limit: 100 }),
    /** Wrong passwords for one account, from anywhere. */
    account: limiter({
      limit: 10,
      skipSuccessfulRequests: true,
      keyGenerator: (req) => req.valid.body.email,
    }),
    /** Password reset emails to one address, whether or not it has an account. */
    reset: limiter({ limit: 5, windowMs: 60 * 60 * 1000, keyGenerator: (req) => req.valid.body.email }),
    /** Every change a member makes, likes, saves and deletes too. The stricter ones below count as well. */
    change: limiter({
      limit: 300,
      skip: (req) => req.method === 'GET' || req.method === 'HEAD',
      keyGenerator: (req) => String(req.user._id),
    }),
    /** Searching reads every collection at once. */
    search: limiter({ limit: 200, keyGenerator: (req) => String(req.user._id) }),
    /** Posting, commenting and listing. */
    write: limiter({ limit: 40, keyGenerator: (req) => String(req.user._id) }),
    /** Likes and reviews of services: enough for anyone, not for pushing someone up the list. */
    engage: limiter({ limit: 60, keyGenerator: (req) => String(req.user._id) }),
    /** Sellers' phone numbers: enough for a buyer, not for a collector. */
    contact: limiter({ limit: 30, keyGenerator: (req) => String(req.user._id) }),
    /** Giving one's own password again: wrong tries only. */
    confirm: limiter({
      limit: 10,
      skipSuccessfulRequests: true,
      keyGenerator: (req) => String(req.user._id),
    }),
    /** Changes made on the admin pages. */
    admin: limiter({ limit: 200, keyGenerator: (req) => String(req.user._id) }),
    /** Roles, suspensions, deleting people, settings. */
    sensitive: limiter({ limit: 40, keyGenerator: (req) => String(req.user._id) }),
    /** Announcements, which reach many people. */
    broadcast: limiter({ limit: 5, windowMs: 60 * 60 * 1000, keyGenerator: (req) => String(req.user._id) }),
    exports: limiter({ limit: 20, keyGenerator: (req) => String(req.user._id) }),
    uploads: limiter({ limit: 40, keyGenerator: (req) => String(req.user._id) }),
  };
}
