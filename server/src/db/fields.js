import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

/** Fields several kinds of content share, defined once. */
export const person = { type: ObjectId, ref: 'User', required: true };
export const text = (max, extra) => ({ type: String, trim: true, maxlength: max, ...extra });
export const required = (max) => text(max, { required: true });
export const rupees = { type: Number, min: 0, max: 1_000_000_000 };
export const photoIds = { type: [String], default: [], validate: (list) => list.length <= 8 };
/** Set only by the local sample seed (server/dev). */
export const isSample = { type: Boolean, default: undefined };

/** Businesses, events and promotions are checked by an admin before anyone sees them. */
export const REVIEW = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  HIDDEN: 'hidden',
});
/** Kept when an admin decides, to show who did and how long people wait. */
export const reviewRecord = {
  reviewedAt: Date,
  reviewedBy: { type: ObjectId, ref: 'User' },
  reviewMs: { type: Number, min: 0 }, // from being sent in to being decided
};
export const reviewStatus = { type: String, enum: Object.values(REVIEW), default: REVIEW.PENDING };
