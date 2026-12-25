import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { KINDS } from '../content/kinds.js';
import { notifyPublished } from '../notifications/publish.js';
import { closeReports } from '../reports/report.model.js';

/**
 * Approves, sends back or hides anything people publish and writes it down. Its owner sees where it stands under
 * My Activity. An event, offer or promotion that becomes visible is news for everyone.
 * `version` is the updatedAt the administrator saw, so nobody approves words that changed meanwhile.
 */
export async function decide(kind, id, { decision, note, version }, admin) {
  const { Model, live, owner, name } = KINDS[kind];
  const doc = await Model.findById(id).lean();
  if (!doc) throw AppError.notFound(`This ${kind} is no longer here.`);
  if (!canContent(admin, 'approve', kind, doc)) throw AppError.forbidden();
  if (
    !Object.values(REVIEW).includes(decision) ||
    !Model.schema.path('status').enumValues.includes(status(decision, live))
  )
    throw AppError.invalid(`A ${kind} cannot be ${decision}.`);

  const now = new Date();
  const change = { $set: { status: status(decision, live), reviewedAt: now, reviewedBy: admin._id } };
  if (doc.status === REVIEW.PENDING) change.$set.reviewMs = Math.max(now - doc.updatedAt, 0);
  if (note) change.$set.reviewNote = note;
  else change.$unset = { reviewNote: 1 };
  const same = { _id: id, ...(version && { updatedAt: new Date(version) }) };
  if (!(await Model.findOneAndUpdate(same, change).lean())) {
    if (!(await Model.exists({ _id: id }))) throw AppError.notFound(`This ${kind} is no longer here.`);
    throw AppError.conflict(`This ${kind} changed while you were reading it. Reload and check it again.`);
  }
  if (decision === REVIEW.HIDDEN) await closeReports(id);
  if (decision === REVIEW.APPROVED) await notifyPublished(kind, id);
  await recordAudit(admin, {
    action: `content.${ACTIONS[decision]}`,
    targetKind: kind,
    targetId: doc._id,
    targetName: name(doc),
    targetUserId: doc[owner],
    note,
    detail: { from: doc.status, to: status(decision, live) },
  });
}

const ACTIONS = { approved: 'approve', rejected: 'reject', hidden: 'hide' };
/** A listing or post that is approved is simply live, which each kind has its own word for. */
const status = (decision, live) => (decision === REVIEW.APPROVED ? live : decision);
