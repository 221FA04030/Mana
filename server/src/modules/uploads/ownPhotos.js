import { AppError } from '../../utils/AppError.js';
import { ownsPhoto } from './cloudinary.js';

/** For an edit: a photo that is already there may stay, whoever added it; a new one must be this person's own. */
export function assertMayUsePhotos(photoIds, { kept, purpose, user }) {
  const mayUse = (photo) => kept.includes(photo) || ownsPhoto(photo, purpose, user._id);
  if (!photoIds.every(mayUse)) throw AppError.invalid('Choose photos you uploaded.');
}

/** After validBody: every photo must be one this person uploaded for this purpose. */
export const ownPhotos = (purpose) => (req, _res, next) => {
  if (!req.valid.body.photoIds.every((photo) => ownsPhoto(photo, purpose, req.user._id))) {
    throw AppError.invalid('Choose photos you uploaded.');
  }
  next();
};
