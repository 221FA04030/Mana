import { REVIEW } from '../../db/fields.js';
import { toStats, toSummary } from '../providers/stats.js';
import { largePhotos, photoUrl } from '../uploads/cloudinary.js';

const joined = (...parts) => parts.filter(Boolean).join(' · ');
const WIDE = { width: 560, height: 280 };
const SQUARE = { width: 240, height: 240 };
const rating = (d) => (d.ratingCount > 0 ? d.ratingAverage : null);

const food = (d) => ({
  label: d.category,
  detail: joined(d.knownFor, d.address ?? d.locality),
  rating: rating(d),
  hours: d.hours ?? null,
  priceFrom: d.priceFrom ?? null,
  priceTo: d.priceTo ?? null,
});

const cardFields = {
  'street-food': food,
  restaurant: food,
  hotel: (d) => ({
    category: d.category,
    priceFrom: d.priceFrom,
    priceTo: d.priceTo,
    address: d.address ?? d.locality,
    rating: rating(d),
    amenities: d.amenities ?? [],
  }),
  service: (d) => ({ trade: d.category, locality: d.locality, phone: d.phone, ...toStats(d) }),
  business: (d) => ({ category: d.category, address: joined(d.address, d.locality) }),
};
const HAS_SQUARE_PHOTO = new Set(['service', 'business']);

/** What no card shows, so lists need not read it. */
export const NOT_ON_PLACE_CARDS = '-description -menu -reviewNote';

export const toPlaceCard = (d, config) => ({
  id: String(d._id),
  type: d.type,
  name: d.name,
  status: d.status,
  imageUrl: photoUrl(config, d.photoIds[0], HAS_SQUARE_PHOTO.has(d.type) ? SQUARE : WIDE),
  ...cardFields[d.type](d),
});

/** Details nobody gave are null, never guessed. */
export const toPlace = (d, config) => ({
  id: String(d._id),
  type: d.type,
  name: d.name,
  category: d.category,
  knownFor: d.knownFor ?? null,
  description: d.description ?? null,
  locality: d.locality,
  address: d.address ?? null,
  hours: d.hours ?? null,
  phone: d.phone ?? null,
  priceFrom: d.priceFrom ?? null,
  priceTo: d.priceTo ?? null,
  menu: d.menu ?? null,
  amenities: d.amenities ?? [],
  rating: rating(d),
  ratingCount: d.ratingCount,
  photos: largePhotos(config, d.photoIds),
  ...(d.type === 'service' && {
    ...toSummary(d),
    experienceYears: d.experienceYears ?? null,
    isVerified: d.status === REVIEW.APPROVED, // an administrator has checked it
  }),
});
