import { AppError } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(AppError.notFound());
}

/** Express marks bad client input (malformed JSON, oversized body) with a 4xx status of its own. */
const isClientError = (err) => err.status >= 400 && err.status < 500;

// Express recognises an error handler by its four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res
      .status(err.status)
      .json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (isClientError(err)) {
    return res
      .status(err.status)
      .json({ error: { code: 'bad_request', message: 'The request could not be read.' } });
  }
  console.error(err);
  return res
    .status(500)
    .json({ error: { code: 'internal', message: 'Something went wrong. Please try again.' } });
}
