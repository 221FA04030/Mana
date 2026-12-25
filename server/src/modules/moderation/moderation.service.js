import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { HIDDEN, KINDS } from '../content/kinds.js';
import { Event } from '../events/event.model.js';
import { Job } from '../jobs/job.model.js';
import { Listing } from '../listings/listing.model.js';
import { notifyDecision } from '../notifications/notify.js';
import { Place } from '../places/place.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { StreetFoodListing } from '../streetfood/streetFood.model.js';
import { closeReports, Report, UNSETTLED } from '../reports/report.model.js';

export async function getSummary() {
  const waiting = { status: REVIEW.PENDING };
  const [reported, ...queues] = await Promise.all([
    Report.distinct('targetId', { status: { $in: UNSETTLED } }),
    ...[Place, StreetFoodListing, Job, Event, Promotion, Listing].map((Model) =>
      Model.countDocuments(waiting),
    ),
  ]);
  return { reported: reported.length, waiting: queues.reduce((sum, n) => sum + n, 0) };
}

/** Hiding and bringing back anything people publish, which needs the approving permission for its module. */
async function change(kind, id, isRight, update, admin, { outcome, note, action }) {
  const { Model, owner, name } = KINDS[kind];
  const doc = await Model.findById(id).lean();
  if (doc && !canContent(admin, 'approve', kind, doc)) throw AppError.forbidden();
  const done = doc && isRight(doc) && (await Model.updateOne({ _id: id, status: doc.status }, update));
  if (!done?.matchedCount) {
    throw AppError.notFound('This is no longer here, or someone has already dealt with it.');
  }
  await notifyDecision({ kind, targetId: id, ownerId: doc[owner], actorId: admin._id, outcome, note });
  await recordAudit(admin, {
    action,
    targetKind: kind,
    targetId: doc._id,
    targetName: name(doc),
    targetUserId: doc[owner],
    note,
  });
}

/** Posts have no page of their own once hidden, so they keep no note; everything else shows it to its owner. */
const keepsNote = (kind) => kind !== 'post';

export async function hide(kind, id, note, admin) {
  const update = { $set: { status: HIDDEN, ...(keepsNote(kind) && { reviewNote: note }) } };
  const news = { outcome: 'hidden', note, action: 'content.hide' };
  await change(kind, id, (doc) => doc.status !== HIDDEN, update, admin, news);
  await closeReports(id);
}

/** Undoes a hide. */
export async function restore(kind, id, admin) {
  const update = {
    $set: { status: KINDS[kind].live },
    ...(keepsNote(kind) && { $unset: { reviewNote: 1 } }),
  };
  const news = { outcome: 'restored', action: 'content.restore' };
  await change(kind, id, (doc) => doc.status === HIDDEN, update, admin, news);
}
