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
    /** Posting, commenting and listing. */
    write: limiter({ limit: 40, keyGenerator: (req) => String(req.user._id) }),
    /** Sellers' phone numbers: enough for a buyer, not for a collector. */
    contact: limiter({ limit: 30, keyGenerator: (req) => String(req.user._id) }),
    uploads: limiter({ limit: 40, keyGenerator: (req) => String(req.user._id) }),
  };
}
