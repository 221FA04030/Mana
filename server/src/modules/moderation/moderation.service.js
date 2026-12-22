import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { toPage } from '../../utils/pages.js';
import { HIDDEN, KINDS, loadTargets } from '../content/kinds.js';
import { Event } from '../events/event.model.js';
import { Listing } from '../listings/listing.model.js';
import { notifyDecision } from '../notifications/notify.js';
import { Place } from '../places/place.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { closeReports, Report } from '../reports/report.model.js';

/** Open reports, one row per reported thing: the most reported first, then the longest waiting. */
export async function listReported({ page }, config) {
  const { skip, limit, slice } = toPage(page);
  const rows = await Report.aggregate([
    { $match: { status: 'open' } },
    { $sort: { createdAt: 1 } },
    {
      $group: {
        _id: '$targetId',
        kind: { $first: '$kind' },
        count: { $sum: 1 },
        since: { $first: '$createdAt' },
        reports: { $firstN: { input: { reason: '$reason', note: '$note' }, n: 10 } },
      },
    },
    { $sort: { count: -1, since: 1, _id: 1 } },
    { $skip: skip },
    { $limit: limit },
  ]);
  const { docs, meta } = slice(rows);
  const targetOf = await loadTargets(docs.map(({ _id, kind }) => ({ kind, targetId: _id })));
  const data = docs.flatMap(({ _id, kind, count, since, reports }) => {
    const doc = targetOf(_id);
    if (!doc) return [];
    const card = KINDS[kind].toCard(doc, config);
    return [{ id: String(_id), kind, count, since, reports, card, isHidden: doc.status === HIDDEN }];
  });
  return { data, meta };
}

export async function getSummary() {
  const waiting = { status: REVIEW.PENDING };
  const [reported, ...queues] = await Promise.all([
    Report.distinct('targetId', { status: 'open' }),
    ...[Place, Event, Promotion, Listing].map((Model) => Model.countDocuments(waiting)),
  ]);
  return { reported: reported.length, waiting: queues.reduce((sum, n) => sum + n, 0) };
}

const isReviewed = (kind) => ['place', 'event', 'promotion'].includes(kind);

async function change(kind, id, filter, update, news) {
  const { Model, owner } = KINDS[kind];
  const doc = await Model.findOneAndUpdate({ _id: id, ...filter }, update).lean();
  if (!doc) throw AppError.notFound('This is no longer here, or someone has already dealt with it.');
  await notifyDecision({ kind, targetId: id, ownerId: doc[owner], ...news });
}

export async function hide(kind, id, note, admin) {
  const fields = { status: HIDDEN, ...(isReviewed(kind) && { reviewNote: note }) };
  const news = { outcome: 'hidden', note, actorId: admin._id };
  await change(kind, id, { status: { $ne: HIDDEN } }, { $set: fields }, news);
  await closeReports(id);
}

/** Undoes a hide. */
export async function restore(kind, id, admin) {
  const update = {
    $set: { status: KINDS[kind].live },
    ...(isReviewed(kind) && { $unset: { reviewNote: 1 } }),
  };
  await change(kind, id, { status: HIDDEN }, update, { outcome: 'restored', actorId: admin._id });
}
