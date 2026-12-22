import { moduleOf } from '../access/permissions.js';
import { isOn } from '../settings/settings.js';
import { Listing } from './listing.model.js';
import { RENTAL_TYPES, reviewStatusOf } from './rentals.js';

/** Bikes and cars can be switched off one by one; the page they share then shows only the other. */
export const rentalTypesOn = (settings) =>
  RENTAL_TYPES.filter((type) => isOn(settings, moduleOf('listing', type)));

async function countFree(types) {
  const counts = await Promise.all(
    // `available` belongs to these types, not to the shared schema.
    types.map((type) =>
      Listing.countDocuments({ status: 'active', type, available: true }, { strictQuery: false }),
    ),
  );
  return Object.fromEntries(types.map((type, i) => [type, counts[i]]));
}

/** How many bikes and cars can be rented right now. */
export const countAvailable = (settings) => countFree(rentalTypesOn(settings));

/** For staff: numbers for bikes and for cars, whichever of them they may see. */
export async function getRentalStats(types) {
  const [rows, available] = await Promise.all([
    Listing.aggregate([
      { $match: { type: { $in: types } } },
      { $group: { _id: { type: '$type', status: '$status' }, n: { $sum: 1 } } },
    ]),
    countFree(types),
  ]);
  const stats = Object.fromEntries(
    types.map((type) => [
      type,
      { total: 0, available: available[type], pending: 0, approved: 0, rejected: 0, hidden: 0 },
    ]),
  );
  for (const { _id, n } of rows) {
    stats[_id.type].total += n;
    stats[_id.type][reviewStatusOf(_id.status)] += n;
  }
  return stats;
}
