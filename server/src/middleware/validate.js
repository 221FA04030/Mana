import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

/** Checks a part of the request against a schema; handlers read the clean result from req.valid. */
const validate = (part) => (schema) => (req, _res, next) => {
  const result = schema.safeParse(req[part] ?? {});
  if (!result.success) {
    // An address with an impossible id is simply a page that does not exist.
    if (part === 'params') throw AppError.notFound();
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    throw AppError.invalid(details[0].message, details);
  }
  req.valid = { ...req.valid, [part]: result.data };
  next();
};

export const validBody = validate('body');
export const validQuery = validate('query');
export const validParams = validate('params');

export const objectId = z.string().regex(/^[0-9a-f]{24}$/, 'Not a valid id');
/** Checks every named id in the address: validIds('id'), validIds('id', 'commentId'). */
export const validIds = (...names) =>
  validParams(z.object(Object.fromEntries(names.map((name) => [name, objectId]))));
