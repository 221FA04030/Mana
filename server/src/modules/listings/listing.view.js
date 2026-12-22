import { largePhotos, photoUrl } from '../uploads/cloudinary.js';
import { toProfile } from '../users/user.view.js';

import { isRental, reviewStatusOf } from './rentals.js';

const joined = (...parts) => parts.filter(Boolean).join(' · ');
const DRIVER = { self: 'Self-drive', with_driver: 'With driver', both: 'Self-drive or with driver' };
const HOUSE_KIND = { house: 'House', flat: 'Flat', room: 'Room', hostel: 'Hostel' };
const SUITS = { family: 'Family', bachelors: 'Bachelors' };

const ride = (d, features, note) => ({
  name: d.title,
  pricePerDay: d.price,
  pricePerWeek: d.pricePerWeek ?? null,
  pricePerMonth: d.pricePerMonth ?? null,
  label: d.available ? features || 'Available Now' : 'Booked',
  note,
});

const cardFields = {
  product: (d) => ({ title: d.title, price: d.price, condition: d.condition }),
  bike: (d) => ride(d, '', d.address ?? d.locality),
  car: (d) => ride(d, joined(`${d.seats} Seater`, d.ac && 'AC'), DRIVER[d.driver]),
  house: (d) => ({
    title: d.title,
    tag: joined(d.bedrooms ? `${d.bedrooms} BHK` : HOUSE_KIND[d.kind], SUITS[d.suits]),
    address: d.address ?? d.locality,
    rentPerMonth: d.price,
  }),
};

export const toListingCard = (d, config) => ({
  id: String(d._id),
  type: d.type,
  locality: d.locality,
  status: d.status,
  imageUrl: photoUrl(config, d.photoIds[0], { width: 560, height: 400 }),
  ...cardFields[d.type](d),
});

const DETAILS = [
  ...['condition', 'available', 'brand', 'kind', 'seats', 'ac', 'driver', 'bedrooms', 'suits'],
  ...['pricePerWeek', 'pricePerMonth'],
];

/** Where a rental stands, for its owner and admins. Other listings are not checked first. */
const toReview = (d) => ({
  status: reviewStatusOf(d.status),
  note: d.reviewNote ?? null,
  version: d.updatedAt,
});

/**
 * `ownerId` must be populated. The phone goes only to those who may edit the listing; everyone else asks
 * for it.
 */
export const toListing = (d, config, { isMine, isSaved, isAdmin }) => ({
  id: String(d._id),
  type: d.type,
  title: d.title,
  description: d.description ?? '',
  price: d.price,
  locality: d.locality,
  address: d.address ?? '',
  status: d.status,
  createdAt: d.createdAt,
  photos: largePhotos(config, d.photoIds),
  details: Object.fromEntries(DETAILS.filter((key) => d[key] !== undefined).map((key) => [key, d[key]])),
  owner: toProfile(d.ownerId, config),
  phone: isMine || (isAdmin && isRental(d.type)) ? d.phone : undefined,
  review: isRental(d.type) && (isMine || isAdmin) ? toReview(d) : undefined,
  isMine,
  isSaved,
});
