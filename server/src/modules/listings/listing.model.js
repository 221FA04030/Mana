import mongoose from 'mongoose';
import { isSample, person, photoIds, required, reviewRecord, rupees, text } from '../../db/fields.js';
import { BIKE_BRANDS, BIKE_KINDS, CAR_BRANDS, CAR_KINDS, FUELS, GEARBOXES } from './rentals.js';

/** Things people sell or rent out. One collection; each type adds its own fields below. */
const listingSchema = new mongoose.Schema(
  {
    ownerId: person,
    title: required(100),
    description: text(2000),
    /** For a product the whole price; for bikes and cars per day; for houses per month. */
    price: { ...rupees, required: true },
    locality: required(60),
    address: text(160),
    /** Given only to signed-in people who ask (POST /listings/:id/contact). */
    phone: { type: String, required: true, match: /^\+\d{8,15}$/, select: false },
    photoIds,
    /** Bikes and cars always wait for approval; the rest only while the platform setting says so. */
    status: { type: String, enum: ['active', 'closed', 'hidden', 'pending', 'rejected'], default: 'active' },
    reviewNote: text(300), // why a moderator sent it back or hid it; for the owner
    ...reviewRecord,
    isSample,
  },
  { timestamps: true, discriminatorKey: 'type' },
);
// Lists sort by createdAt, then _id. With both in the index MongoDB reads one page, not every match.
listingSchema.index({ status: 1, type: 1, locality: 1, createdAt: -1, _id: -1 });
listingSchema.index({ status: 1, type: 1, createdAt: -1, _id: -1 });
listingSchema.index({ status: 1, type: 1, price: 1, _id: -1 }); // cheapest first
listingSchema.index({ status: 1, type: 1, price: -1, _id: -1 }); // dearest first
listingSchema.index({ ownerId: 1, createdAt: -1 });

listingSchema.index({ type: 1, createdAt: -1 }); // the admin's lists
listingSchema.index({ status: 1, updatedAt: 1 }); // the review queue

/** Optional, so what was listed before these existed stays valid. */
export const PRODUCT_CATEGORIES = Object.freeze([
  ...['electronics', 'mobiles', 'appliances', 'furniture', 'vehicles', 'fashion'],
  ...['books', 'sports', 'kids', 'other'],
]);
export const FURNISHING = Object.freeze(['furnished', 'semi', 'unfurnished']);

export const LISTING_TYPES = Object.freeze(['product', 'bike', 'car', 'house']);
export const Listing = mongoose.model('Listing', listingSchema);

const type = (name, fields) => Listing.discriminator(name, new mongoose.Schema(fields), name.toLowerCase());

export const Product = type('Product', {
  condition: { type: String, enum: ['new', 'like_new', 'good', 'fair'], required: true },
  category: { type: String, enum: PRODUCT_CATEGORIES },
});
/** What bikes and cars share. Older ones have no brand, kind, terms, or price but the daily one. */
const rental = (brands, kinds) => ({
  available: { type: Boolean, default: true },
  brand: { type: String, enum: brands },
  kind: { type: String, enum: kinds },
  pricePerHour: rupees,
  pricePerWeek: rupees,
  pricePerMonth: rupees,
  terms: text(500), // deposit, papers needed, fuel, helmets
});
export const Bike = type('Bike', rental(BIKE_BRANDS, BIKE_KINDS));
export const Car = type('Car', {
  ...rental(CAR_BRANDS, CAR_KINDS),
  seats: { type: Number, min: 2, max: 20, required: true },
  ac: { type: Boolean, default: false },
  fuel: { type: String, enum: FUELS }, // older cars have neither this nor the next
  gearbox: { type: String, enum: GEARBOXES },
  driver: { type: String, enum: ['self', 'with_driver', 'both'], required: true },
});
export const House = type('House', {
  kind: { type: String, enum: ['house', 'flat', 'room', 'hostel'], required: true },
  bedrooms: { type: Number, min: 0, max: 20 },
  furnishing: { type: String, enum: FURNISHING },
  suits: { type: String, enum: ['family', 'bachelors', 'anyone'], default: 'anyone' },
});
