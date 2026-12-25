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

export const FOOD_CATEGORIES = Object.freeze([
  'pani_puri',
  'biryani',
  'dosa_idli',
  'chaat_snacks',
  'shawarma',
  'momos',
  'tiffins',
  'sweets',
  'ice_cream',
  'juice',
  'tea_coffee',
  'other',
]);
export const MOST_ITEMS = 60;

/** A stall or cart that sells food on the street. */
const streetFoodSchema = new mongoose.Schema(
  {
    ownerId: person,
    name: required(100),
    vendorName: text(60),
    category: { type: String, enum: FOOD_CATEGORIES, required: true },
    description: text(2000),
    /** The menu. A dish without a price just has none. */
    items: {
      type: [{ _id: false, name: required(80), price: rupees }],
      default: [],
      validate: (list) => list.length <= MOST_ITEMS,
    },
    /** From the menu's prices when it has any; otherwise what the vendor says. */
    priceFrom: rupees,
    priceTo: rupees,
    locality: required(60),
    address: required(160),
    phone: { type: String, match: /^\+\d{8,15}$/ },
    hours: text(120), // as people say it: "4 PM to 10 PM, closed on Monday"
    /** Nobody can rate a stall on the site yet: these are only what an older listing already had. */
    ratingAverage: { type: Number, min: 1, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    photoIds,
    status: reviewStatus,
    ...reviewRecord,
    reviewNote: text(300), // why an admin sent it back or hid it; for the owner
    isSample,
  },
  { timestamps: true },
);
streetFoodSchema.index({ status: 1, createdAt: -1, _id: -1 });
streetFoodSchema.index({ status: 1, category: 1, createdAt: -1, _id: -1 });
streetFoodSchema.index({ status: 1, locality: 1, createdAt: -1, _id: -1 });
streetFoodSchema.index({ status: 1, updatedAt: 1 }); // the review queue
streetFoodSchema.index({ ownerId: 1, createdAt: -1 });

export const StreetFoodListing = mongoose.model('StreetFoodListing', streetFoodSchema);
