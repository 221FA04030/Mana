import mongoose from 'mongoose';
import { isSample, person, photoIds, required, reviewStatus, text } from '../../db/fields.js';

/** A banner at the top of Home, or an offer card at the bottom. Paid ones are always labelled. */
const promotionSchema = new mongoose.Schema(
  {
    ownerId: person,
    placement: { type: String, enum: ['banner', 'offer'], required: true },
    title: required(80),
    subtitle: required(140),
    tag: text(20),
    tone: { type: String, enum: ['mint', 'blue', 'coral', 'amber'], default: 'mint' },
    module: { type: String, maxlength: 20 }, // the Home module a banner opens
    code: text(20),
    sponsored: { type: Boolean, required: true },
    photoIds,
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    status: reviewStatus,
    isSample,
  },
  { timestamps: true },
);
promotionSchema.index({ status: 1, placement: 1, endsAt: 1 });

export const Promotion = mongoose.model('Promotion', promotionSchema);
