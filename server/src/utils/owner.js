import { AppError } from './AppError.js';
import { canContent } from '../modules/access/access.js';

export const isOwner = (user, ownerId) => Boolean(user) && String(user._id) === String(ownerId);

/** People remove their own things; staff may remove what their role lets them. `doc` tells the module. */
export const mayRemove = (user, ownerId, kind, doc) =>
  isOwner(user, ownerId) || canContent(user, 'delete', kind, doc);

export function assertMayRemove(...who) {
  if (!mayRemove(...who)) throw AppError.forbidden();
}
