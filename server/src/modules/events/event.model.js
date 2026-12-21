import mongoose from 'mongoose';
import { isSample, person, photoIds, required, reviewStatus, rupees, text } from '../../db/fields.js';

const eventSchema = new mongoose.Schema(
  {
    organiserId: person,
    name: required(100),
    description: text(2000),
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    venue: required(120),
    locality: required(60),
    price: rupees, // 0 is free; missing means not stated
    registrationUrl: { type: String, match: /^https:\/\//, maxlength: 500 },
    photoIds,
    status: reviewStatus,
    isSample,
  },
  { timestamps: true },
);
eventSchema.index({ status: 1, endsAt: 1 });

export const Event = mongoose.model('Event', eventSchema);
