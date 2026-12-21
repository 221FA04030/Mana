import { photoUrl } from '../uploads/cloudinary.js';

/** Database documents -> the public shape Home's cards read. Owners and other private fields never leave. */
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

export const event = (d, config) => ({
  ...base(d, config),
  name: d.name,
  startsAt: d.startsAt,
  venue: d.venue,
  price: d.price,
});

export const offer = (d, config) => ({
  ...base(d, config),
  title: d.title,
  description: d.subtitle,
  code: d.code,
  sponsored: d.sponsored,
});
