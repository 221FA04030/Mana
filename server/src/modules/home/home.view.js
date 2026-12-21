import { photoUrl } from '../uploads/cloudinary.js';
import { toAuthor } from '../users/user.view.js';

/** Database documents -> the public shape Home's cards read. Owners and other private fields never leave. */
const joined = (...parts) => parts.filter(Boolean).join(' · ');
const wide = { width: 560, height: 280 };
const square = { width: 240, height: 240 };
const photo = (doc, config, size) => photoUrl(config, doc.photoIds[0], size);
const base = (doc, config, size = wide) => ({ id: String(doc._id), imageUrl: photo(doc, config, size) });

export const banner = (d, config) => ({
  ...base(d, config, square),
  module: d.module,
  tone: d.tone,
  tag: d.sponsored ? 'Sponsored' : d.tag,
  title: d.title,
  subtitle: d.subtitle,
});

export const post = (d, config) => ({
  ...base(d, config),
  author: toAuthor(d.authorId, config),
  locality: d.locality,
  createdAt: d.createdAt,
  text: d.text,
  likeCount: d.likeCount,
  commentCount: d.commentCount,
});

export const product = (d, config) => ({
  ...base(d, config),
  title: d.title,
  price: d.price,
  condition: d.condition,
  locality: d.locality,
});

const DRIVER = { self: 'Self-drive', with_driver: 'With driver', both: 'Self-drive or with driver' };
export const ride = (d, config) => {
  const isCar = d.type === 'car';
  const features = isCar && joined(`${d.seats} Seater`, d.ac && 'AC');
  return {
    ...base(d, config),
    type: d.type,
    name: d.title,
    pricePerDay: d.price,
    label: d.available ? features || 'Available Now' : 'Booked',
    note: isCar ? DRIVER[d.driver] : (d.address ?? d.locality),
  };
};

const HOUSE_KIND = { house: 'House', flat: 'Flat', room: 'Room', hostel: 'Hostel' };
const SUITS = { family: 'Family', bachelors: 'Bachelors' };
export const house = (d, config) => ({
  ...base(d, config, square),
  title: d.title,
  tag: joined(d.bedrooms ? `${d.bedrooms} BHK` : HOUSE_KIND[d.kind], SUITS[d.suits]),
  address: d.address ?? d.locality,
  rentPerMonth: d.price,
});

const rating = (d) => (d.ratingCount > 0 ? d.ratingAverage : null);

export const food = (d, config) => ({
  ...base(d, config),
  type: d.type,
  name: d.name,
  label: d.category,
  detail: joined(d.knownFor, d.address ?? d.locality),
  rating: rating(d),
});

export const stay = (d, config) => ({
  ...base(d, config),
  name: d.name,
  priceFrom: d.priceFrom,
  priceTo: d.priceTo,
  address: d.address ?? d.locality,
});

export const event = (d, config) => ({
  ...base(d, config),
  name: d.name,
  startsAt: d.startsAt,
  venue: d.venue,
  price: d.price,
});

export const service = (d, config) => ({
  ...base(d, config, square),
  trade: d.category,
  name: d.name,
  locality: d.locality,
  rating: rating(d),
  phone: d.phone,
});

export const business = (d, config) => ({
  ...base(d, config, square),
  category: d.category,
  name: d.name,
  address: joined(d.address, d.locality),
});

export const offer = (d, config) => ({
  ...base(d, config),
  title: d.title,
  description: d.subtitle,
  code: d.code,
  sponsored: d.sponsored,
});
