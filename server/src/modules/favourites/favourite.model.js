import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

/** A listing someone saved to find again. */
const favouriteSchema = new mongoose.Schema(
  { userId: person, listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true } },
  { timestamps: { createdAt: true, updatedAt: false } },
);
favouriteSchema.index({ userId: 1, listingId: 1 }, { unique: true });
favouriteSchema.index({ listingId: 1 });

export const Favourite = mongoose.model('Favourite', favouriteSchema);
