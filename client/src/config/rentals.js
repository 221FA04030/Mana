import { LISTING_TYPES } from './listingTypes.js';

/** The two categories inside Rentals. The keys are the API's listing types. */
export const RENTAL_TYPES = { bike: LISTING_TYPES.bike, car: LISTING_TYPES.car };
export const isRental = (type) => Object.hasOwn(RENTAL_TYPES, type);

/** What a filter may be on every rental; each category adds its own `filters`. */
export const RENTAL_FILTERS = [
  { name: 'duration', label: 'Rent by the', options: { '': 'Day', week: 'Week', month: 'Month' } },
  { name: 'available', label: 'Availability', options: { true: 'Available now' } },
];

/** /rentals with a category and filters: rentalsPath('bike', { q: 'activa' }). */
export function rentalsPath(type, values = {}) {
  const query = new URLSearchParams({ ...(type && { type }), ...values }).toString();
  return query ? `/rentals?${query}` : '/rentals';
}
