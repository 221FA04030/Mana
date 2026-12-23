import { largePhotos, photoUrl } from '../uploads/cloudinary.js';

/** What no card shows, so lists need not read it. */
export const NOT_ON_EVENT_CARDS = '-description -registrationUrl -reviewNote';

export const toEventCard = (d, config) => ({
  id: String(d._id),
  name: d.name,
  startsAt: d.startsAt,
  endsAt: d.endsAt,
  venue: d.venue,
  locality: d.locality,
  category: d.category ?? null,
  price: d.price,
  status: d.status,
  imageUrl: photoUrl(config, d.photoIds[0], { width: 560, height: 280 }),
});

/** A price nobody stated is null, which is not the same as free (0). */
export const toEvent = (d, config) => ({
  id: String(d._id),
  name: d.name,
  description: d.description ?? null,
  startsAt: d.startsAt,
  endsAt: d.endsAt,
  venue: d.venue,
  locality: d.locality,
  organizer: d.organizer ?? null,
  category: d.category ?? null,
  price: d.price ?? null,
  registrationUrl: d.registrationUrl ?? null,
  phone: d.phone ?? null,
  photos: largePhotos(config, d.photoIds),
});
