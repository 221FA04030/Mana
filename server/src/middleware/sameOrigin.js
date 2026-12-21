import { AppError } from '../utils/AppError.js';

const READ_ONLY = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Stops other websites from sending requests with a visitor's session (CSRF). Browsers always send
 * Origin with these requests; tools without one carry no visitor's cookies.
 */
export const sameOrigin = (appOrigin) => (req, _res, next) => {
  const origin = req.get('origin');
  if (!READ_ONLY.has(req.method) && origin && origin !== appOrigin) throw AppError.forbidden();
  next();
};
