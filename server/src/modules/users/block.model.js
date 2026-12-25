import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

/** Someone who does not want to meet another person here. Only the one who blocked can see it. */
const blockSchema = new mongoose.Schema(
  { userId: person, blockedId: person },
  { timestamps: { createdAt: true, updatedAt: false } },
);
blockSchema.index({ userId: 1, blockedId: 1 }, { unique: true });
blockSchema.index({ blockedId: 1 });

export const Block = mongoose.model('Block', blockSchema);
