import { ROLES } from '../modules/users/user.model.js';
import { AppError } from './AppError.js';

export const isOwner = (user, ownerId) => Boolean(user) && String(user._id) === String(ownerId);

/** People remove their own things; admins may remove anyone's. */
export const mayRemove = (user, ownerId) => isOwner(user, ownerId) || user?.role === ROLES.ADMIN;

export function assertMayRemove(user, ownerId) {
  if (!mayRemove(user, ownerId)) throw AppError.forbidden();
}
