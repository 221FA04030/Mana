import mongoose from 'mongoose';
import {
  isSample,
  person,
  photoIds,
  required,
  reviewRecord,
  reviewStatus,
  rupees,
  text,
} from '../../db/fields.js';
import { heroFields } from '../hero/hero.fields.js';

export const PLACEMENTS = Object.freeze(['banner', 'offer']);
export const TARGET_TYPES = Object.freeze(['place', 'event', 'stall']);
export const TONES = Object.freeze(['mint', 'blue', 'coral', 'amber']);

/** An offer, or an advertisement (placement "banner"). What a business promotes is always labelled. */
const promotionSchema = new mongoose.Schema(
  {
    ownerId: person,
    placement: { type: String, enum: PLACEMENTS, required: true },
    title: required(80),
    subtitle: required(140),
    description: text(2000),
    businessName: text(80), // who it is from; without one, the place it opens says so
    locality: text(60),
    address: text(120),
    phone: { type: String, match: /^\+\d{8,15}$/ },
    /** Offers only. The discount follows from the prices when both are given. */
    originalPrice: rupees,
    offerPrice: rupees,
    discountPercent: { type: Number, min: 1, max: 100 },
    /** Advertisements only: the page they lead to, and what the button says. */
    link: { type: String, match: /^https:\/\//, maxlength: 500 },
    ctaText: text(24),
    tag: text(20),
    tone: { type: String, enum: TONES, default: 'mint' },
    module: { type: String, maxlength: 20 }, // the category it belongs to
    /** The place, stall or event it opens. Optional. */
    targetType: { type: String, enum: TARGET_TYPES },
    targetId: mongoose.Schema.Types.ObjectId,
    code: text(20),
    sponsored: { type: Boolean, required: true },
    photoIds,
    ...heroFields,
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
