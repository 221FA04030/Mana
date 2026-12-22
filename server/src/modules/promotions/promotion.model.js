import mongoose from 'mongoose';
import { isSample, person, photoIds, required, reviewRecord, reviewStatus, text } from '../../db/fields.js';

export const PLACEMENTS = Object.freeze(['banner', 'offer']);
export const TARGET_TYPES = Object.freeze(['place', 'event']);
export const TONES = Object.freeze(['mint', 'blue', 'coral', 'amber']);

/** A banner at the top of Home, or an offer card at the bottom. Paid ones are always labelled. */
const promotionSchema = new mongoose.Schema(
  {
    ownerId: person,
    placement: { type: String, enum: PLACEMENTS, required: true },
    title: required(80),
    subtitle: required(140),
    tag: text(20),
    tone: { type: String, enum: TONES, default: 'mint' },
    module: { type: String, maxlength: 20 }, // the category it belongs to
    /** The place or event it opens. Without one it opens its category. */
    targetType: { type: String, enum: TARGET_TYPES },
    targetId: mongoose.Schema.Types.ObjectId,
    code: text(20),
    sponsored: { type: Boolean, required: true },
    photoIds,
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: reviewStatus,
    ...reviewRecord,
    reviewNote: text(300), // why an admin sent it back or hid it; for the owner
    isSample,
  },
  { timestamps: true },
);
promotionSchema.index({ status: 1, placement: 1, endsAt: 1 });
promotionSchema.index({ status: 1, updatedAt: 1 }); // the review queue
promotionSchema.index({ ownerId: 1, createdAt: -1 });

export const Promotion = mongoose.model('Promotion', promotionSchema);
