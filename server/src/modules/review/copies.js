import { AppError } from '../../utils/AppError.js';

/** Sending the same form twice must not publish it twice. Capital letters make no difference. */
export async function refuseCopy(Model, same, message) {
  const copy = await Model.exists({ ...same, status: { $ne: 'hidden' } }).collation({
    locale: 'en',
    strength: 2,
  });
  if (copy) throw AppError.conflict(message);
}
