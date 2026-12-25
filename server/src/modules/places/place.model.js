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
import { STARS, starField } from '../providers/stats.js';

export const PLACE_TYPES = Object.freeze(['restaurant', 'hotel', 'service', 'business']);

/** What a hotel says it has. */
export const AMENITIES = Object.freeze([
  ...['wifi', 'ac', 'parking', 'hot_water', 'tv', 'restaurant', 'breakfast', 'power_backup', 'lift'],
]);

/** Somewhere to eat, stay, shop, or someone to call. Street food has a collection of its own. */
const placeSchema = new mongoose.Schema(
  {
    ownerId: person,
    type: { type: String, enum: PLACE_TYPES, required: true },
    name: required(100),
    category: required(60), // "Andhra Dining", "Electrician", "Handloom & Bridal"
    knownFor: text(80), // "Dum Biryani"
    description: text(2000),
    locality: required(60),
    address: text(160),
    hours: text(120), // as people say it: "6 AM to 11 AM, closed on Sunday"
    phone: { type: String, match: /^\+\d{8,15}$/ },
    menu: text(1500), // somewhere to eat only; one dish to a line
    /** A hotel's rooms per night; somewhere to eat, for one person. */
    priceFrom: rupees,
    priceTo: rupees,
    amenities: { type: [{ type: String, enum: AMENITIES }], default: undefined }, // hotels only
    experienceYears: { type: Number, min: 0, max: 70 }, // a service only, as they say it
    ratingAverage: { type: Number, min: 1, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    /** A service's own numbers, from its reviews and likes; missing means none yet. providers/engagement.service.js keeps them. */
    reviewCount: { type: Number, min: 0 },
    reviewSum: { type: Number, min: 0 },
    stars: Object.fromEntries(STARS.map((rating) => [starField(rating), { type: Number, min: 0 }])),
    likeCount: { type: Number, min: 0 },
    lastReviewAt: Date,
    photoIds,
    status: reviewStatus,
    ...reviewRecord,
    reviewNote: text(300), // why an admin sent it back or hid it; for the owner
    isSample,
  },
  { timestamps: true },
);
// Lists sort by createdAt, then _id. With both in the index MongoDB reads one page, not every match.
placeSchema.index({ status: 1, type: 1, locality: 1, createdAt: -1, _id: -1 });
placeSchema.index({ status: 1, type: 1, createdAt: -1, _id: -1 });
placeSchema.index({ status: 1, type: 1, category: 1, locality: 1 }); // providers of one trade
placeSchema.index({ status: 1, updatedAt: 1 }); // the review queue
placeSchema.index({ ownerId: 1, createdAt: -1 });

placeSchema.index({ type: 1, createdAt: -1 }); // the admin's lists
placeSchema.index({ phone: 1 }, { sparse: true }); // finds duplicates

export const Place = mongoose.model('Place', placeSchema);
