import { photoUrl } from '../uploads/cloudinary.js';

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
