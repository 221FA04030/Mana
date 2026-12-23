import { LISTING_TYPES } from './listingTypes.js';

/** The two categories inside Rentals. The keys are the API's listing types. */
export const RENTAL_TYPES = { bike: LISTING_TYPES.bike, car: LISTING_TYPES.car };
export const isRental = (type) => Object.hasOwn(RENTAL_TYPES, type);

/** How long: prices and their order then mean this length. A day unless another is chosen. */
export const DURATIONS = { hour: 'Hourly', '': 'Daily', week: 'Weekly', month: 'Monthly' };

/** What a filter may be on every rental; each category adds its own `filters`. Only free ones show unless asked. */
export const RENTAL_FILTERS = [
  { name: 'available', label: 'Availability', options: { '': 'Available now', any: 'Booked ones too' } },
];

/** /rentals with a category and filters: rentalsPath('bike', { q: 'activa' }). */
export function rentalsPath(type, values = {}) {
  const query = new URLSearchParams({ ...(type && { type }), ...values }).toString();
  return query ? `/rentals?${query}` : '/rentals';
}
