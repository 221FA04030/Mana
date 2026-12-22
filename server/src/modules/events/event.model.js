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

/** Optional: what kind of event it is. */
export const EVENT_CATEGORIES = Object.freeze([
  ...['festival', 'culture', 'community', 'education', 'health', 'sports', 'market'],
]);

const eventSchema = new mongoose.Schema(
  {
    ownerId: person,
    name: required(100),
    description: text(2000),
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    venue: required(120),
    locality: required(60),
    organizer: text(80),
    category: { type: String, enum: EVENT_CATEGORIES },
    price: rupees, // 0 is free; missing means not stated
    registrationUrl: { type: String, match: /^https:\/\//, maxlength: 500 },
    phone: { type: String, match: /^\+\d{8,15}$/ },
    photoIds,
    ...heroFields,
    status: reviewStatus,
    ...reviewRecord,
    reviewNote: text(300), // why an admin sent it back or hid it; for the owner
    isSample,
  },
  { timestamps: true },
);
eventSchema.index({ status: 1, endsAt: 1 });
eventSchema.index({ status: 1, updatedAt: 1 }); // the review queue
eventSchema.index({ ownerId: 1, createdAt: -1 });

export const Event = mongoose.model('Event', eventSchema);
