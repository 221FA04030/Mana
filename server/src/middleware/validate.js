import { AppError } from '../utils/AppError.js';

/** Checks a part of the request against a schema; handlers read the clean result from req.valid. */
const validate = (part) => (schema) => (req, _res, next) => {
  const result = schema.safeParse(req[part] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    throw AppError.invalid(details[0].message, details);
  }
  req.valid = { ...req.valid, [part]: result.data };
  next();
};

export const validBody = validate('body');
export const validQuery = validate('query');
