import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

export const SAVED_KINDS = Object.freeze(['listing', 'place', 'event', 'job', 'stall']);

/** Something a person saved to find again. */
const favouriteSchema = new mongoose.Schema(
  {
    userId: person,
    kind: { type: String, enum: SAVED_KINDS, required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
favouriteSchema.index({ userId: 1, targetId: 1 }, { unique: true });
favouriteSchema.index({ userId: 1, createdAt: -1 });
favouriteSchema.index({ targetId: 1 });

export const Favourite = mongoose.model('Favourite', favouriteSchema);

export const isSavedBy = async (user, targetId) =>
  Boolean(user && (await Favourite.exists({ userId: user._id, targetId })));
