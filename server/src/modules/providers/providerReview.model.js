import mongoose from 'mongoose';
import { person, text } from '../../db/fields.js';

/** What a customer says about a service provider (a place of type `service`): one per customer and provider. */
const reviewSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
    customerId: person,
    rating: { type: Number, min: 1, max: 5, required: true, validate: Number.isInteger },
    text: text(1000),
  },
  { timestamps: true },
);
reviewSchema.index({ providerId: 1, customerId: 1 }, { unique: true });
reviewSchema.index({ providerId: 1, createdAt: -1, _id: -1 });
reviewSchema.index({ customerId: 1 });

export const ProviderReview = mongoose.model('ProviderReview', reviewSchema);
