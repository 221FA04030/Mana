import { AppError } from '../../utils/AppError.js';
import { ownsPhoto } from './cloudinary.js';

/** After validBody: every photo must be one this person uploaded for this purpose. */
export const ownPhotos = (purpose) => (req, _res, next) => {
  if (!req.valid.body.photoIds.every((photo) => ownsPhoto(photo, purpose, req.user._id))) {
    throw AppError.invalid('Choose photos you uploaded.');
  }
  next();
};
