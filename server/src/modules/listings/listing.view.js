import { largePhotos, photoUrl } from '../uploads/cloudinary.js';
import { toAuthor, toProfile } from '../users/user.view.js';

const joined = (...parts) => parts.filter(Boolean).join(' · ');
const DRIVER = { self: 'Self-drive', with_driver: 'With driver', both: 'Self-drive or with driver' };
const HOUSE_KIND = { house: 'House', flat: 'Flat', room: 'Room', hostel: 'Hostel' };
const SUITS = { family: 'Family', bachelors: 'Bachelors' };

const ride = (d, features, note) => ({
  name: d.title,
  isAvailable: d.available,
  kind: d.kind ?? null,
  pricePerHour: d.pricePerHour ?? null,
  pricePerDay: d.price,
  pricePerWeek: d.pricePerWeek ?? null,
  pricePerMonth: d.pricePerMonth ?? null,
  label: d.available ? features || 'Available Now' : 'Booked',
  note,
});

const cardFields = {
  product: (d) => ({ title: d.title, price: d.price, condition: d.condition, category: d.category ?? null }),
  bike: (d) => ride(d, '', d.address ?? d.locality),
  car: (d) => ({
    ...ride(d, joined(`${d.seats} Seater`, d.ac && 'AC'), DRIVER[d.driver]),
    seats: d.seats ?? null,
    fuel: d.fuel ?? null,
    gearbox: d.gearbox ?? null,
  }),
  house: (d) => ({
    title: d.title,
    tag: joined(d.bedrooms ? `${d.bedrooms} BHK` : HOUSE_KIND[d.kind], SUITS[d.suits]),
    address: d.address ?? d.locality,
    rentPerMonth: d.price,
    kind: d.kind,
    bedrooms: d.bedrooms ?? null,
    furnishing: d.furnishing ?? null,
  }),
};

/** What no card shows, so lists need not read it. */
export const NOT_ON_LISTING_CARDS = '-description -terms -reviewNote';

export const toListingCard = (d, config) => ({
  id: String(d._id),
  type: d.type,
  locality: d.locality,
  status: d.status,
  createdAt: d.createdAt,
  imageUrl: photoUrl(config, d.photoIds[0], { width: 560, height: 400 }),
  photoCount: d.photoIds.length,
  /** Only where the list asked for it, with `ownerId` populated. */
  seller: d.ownerId?.name ? toAuthor(d.ownerId, config) : null,
  ...cardFields[d.type](d),
});

const DETAILS = [
  ...['condition', 'available', 'brand', 'kind', 'seats', 'ac', 'driver', 'bedrooms', 'suits'],
  ...['category', 'furnishing', 'fuel', 'gearbox', 'pricePerHour', 'terms'],
  ...['pricePerWeek', 'pricePerMonth'],
];

/** `ownerId` must be populated. The phone goes only to the owner; everyone else asks for it. */
export const toListing = (d, config, { isMine, isSaved }) => ({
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
  phone: isMine ? d.phone : undefined,
  reviewNote: isMine ? (d.reviewNote ?? null) : undefined,
  /** For the owner's timeline. An edit sends it in again, so while it waits the last change is when. */
  submittedAt: isMine ? (d.status === 'pending' ? d.updatedAt : d.createdAt) : undefined,
  reviewedAt: isMine ? (d.reviewedAt ?? null) : undefined,
  isMine,
  isSaved,
});
