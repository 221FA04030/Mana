import { largePhotos, photoUrl } from '../uploads/cloudinary.js';

/** What no card shows, so lists need not read it. */
export const NOT_ON_STALL_CARDS = '-description -reviewNote';
const DISHES_ON_CARD = 3;

const rating = (d) => (d.ratingCount > 0 ? d.ratingAverage : null);

/** `type` tells it from a restaurant in lists that hold both. Details nobody gave are null, never guessed. */
export const toStallCard = (d, config) => ({
  id: String(d._id),
  type: 'street-food',
  name: d.name,
  category: d.category,
  dishes: d.items.slice(0, DISHES_ON_CARD).map(({ name }) => name),
  locality: d.locality,
  address: d.address,
  hours: d.hours ?? null,
  priceFrom: d.priceFrom ?? null,
  priceTo: d.priceTo ?? null,
  rating: rating(d),
  status: d.status,
  imageUrl: photoUrl(config, d.photoIds[0], { width: 560, height: 280 }),
});

export const toStall = (d, config) => ({
  ...toStallCard(d, config),
  vendorName: d.vendorName ?? null,
  description: d.description ?? null,
  items: d.items.map(({ name, price }) => ({ name, price: price ?? null })),
  phone: d.phone ?? null,
  ratingCount: d.ratingCount,
  photos: largePhotos(config, d.photoIds),
});
