import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

const likeSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
    customerId: person,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
likeSchema.index({ providerId: 1, customerId: 1 }, { unique: true }); // one like per customer
likeSchema.index({ customerId: 1 });

export const ProviderLike = mongoose.model('ProviderLike', likeSchema);
