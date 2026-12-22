import { AppError } from '../../utils/AppError.js';
import { getPage } from '../../utils/pages.js';
import { notifyDecision } from '../notifications/notify.js';
import { closeReports } from '../reports/report.model.js';
import { Listing } from './listing.model.js';
import { toListingCard } from './listing.view.js';
import { RENTAL_TYPES, reviewStatusOf, STATUSES_OF } from './rentals.js';

const RENTALS = { type: { $in: RENTAL_TYPES } };

/** How many bikes and cars can be rented right now. */
export async function countAvailable() {
  const counts = await Promise.all(
    // `available` belongs to these types, not to the shared schema.
    RENTAL_TYPES.map((type) =>
      Listing.countDocuments({ status: 'active', type, available: true }, { strictQuery: false }),
    ),
  );
  return Object.fromEntries(RENTAL_TYPES.map((type, i) => [type, counts[i]]));
}

/** For admins: every rental, whatever its status. What waits comes longest waiting first. */
export async function listRentals({ type, status, page }, config) {
  const filter = {
    ...RENTALS,
    ...(type && { type }),
    ...(status && { status: { $in: STATUSES_OF[status] } }),
  };
  const sort = status === 'pending' ? { updatedAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };
  const { docs, meta } = await getPage(Listing.find(filter).sort(sort), page);
  return { data: docs.map((doc) => toListingCard(doc, config)), meta };
}

/** For admins: numbers for bikes and for cars. */
export async function getStats() {
  const [rows, available] = await Promise.all([
    Listing.aggregate([
      { $match: RENTALS },
      { $group: { _id: { type: '$type', status: '$status' }, n: { $sum: 1 } } },
    ]),
    countAvailable(),
  ]);
  const stats = Object.fromEntries(
    RENTAL_TYPES.map((type) => [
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

/** An admin's decision. `version` is the updatedAt they saw, so nobody approves words that changed since. */
export async function reviewRental(id, { decision, note, version }, admin) {
  const status = decision === 'approved' ? 'active' : decision;
  const change = note
    ? { $set: { status, reviewNote: note } }
    : { $set: { status }, $unset: { reviewNote: 1 } };
  const doc = await Listing.findOneAndUpdate(
    { _id: id, ...RENTALS, updatedAt: new Date(version) },
    change,
  ).lean();
  if (!doc) {
    if (!(await Listing.exists({ _id: id, ...RENTALS }))) {
      throw AppError.notFound('This rental is no longer here.');
    }
    throw AppError.conflict('This rental changed while you were reading it. Reload and check it again.');
  }
  if (status === 'hidden') await closeReports(id);
  await notifyDecision({
    kind: 'listing',
    targetId: id,
    ownerId: doc.ownerId,
    actorId: admin._id,
    outcome: decision,
    note,
  });
}
