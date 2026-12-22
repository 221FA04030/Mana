import { AppError } from '../../utils/AppError.js';
import { toPage } from '../../utils/pages.js';
import { can } from '../access/access.js';
import { moduleOf } from '../access/permissions.js';
import { AuditLog } from '../audit/audit.model.js';
import { recordAudit } from '../audit/audit.js';
import { HIDDEN } from '../content/kinds.js';
import { ModerationNote } from '../moderation/note.model.js';
import { User } from '../users/user.model.js';
import { Report } from './report.model.js';
import { loadReported, TARGETS } from './targets.js';

/** The words staff see, and the stored statuses each covers. */
export const CASE_STATUS = Object.freeze({
  new: ['open'],
  reviewing: ['reviewing'],
  resolved: ['resolved', 'closed'],
  rejected: ['rejected'],
});
const wordFor = (status) => Object.keys(CASE_STATUS).find((word) => CASE_STATUS[word].includes(status));

/** Reported things, one row each: the most reported first, then the longest waiting. Never names reporters. */
export async function listCases({ page, status = 'new', kind }, config) {
  const { skip, limit, slice } = toPage(page);
  const isSettled = ['resolved', 'rejected'].includes(status);
  const rows = await Report.aggregate([
    { $match: { status: { $in: CASE_STATUS[status] }, ...(kind && { kind }) } },
    { $sort: { createdAt: 1 } },
    {
      $group: {
        _id: '$targetId',
        kind: { $first: '$kind' },
        count: { $sum: 1 },
        since: { $first: '$createdAt' },
        settledAt: { $max: '$updatedAt' },
        reports: { $firstN: { input: { reason: '$reason', note: '$note' }, n: 10 } },
      },
    },
    { $sort: isSettled ? { settledAt: -1, _id: 1 } : { count: -1, since: 1, _id: 1 } },
    { $skip: skip },
    { $limit: limit },
  ]);
  const { docs, meta } = slice(rows);
  const targetOf = await loadReported(docs.map((row) => ({ kind: row.kind, targetId: row._id })));
  const data = docs.flatMap(({ _id, ...row }) => {
    const doc = targetOf(_id);
    if (!doc) return [];
    const { kind: about, count, since, reports } = row;
    return [
      {
        id: String(_id),
        kind: about,
        module: moduleOf(about, doc.type) ?? null,
        status,
        count,
        since,
        reports,
        card: TARGETS[about].toCard(doc, config),
        isHidden: doc.status === HIDDEN,
      },
    ];
  });
  return { data, meta };
}

export async function countCases() {
  const rows = await Report.aggregate([
    { $group: { _id: { status: '$status', target: '$targetId' } } },
    { $group: { _id: '$_id.status', count: { $sum: 1 } } },
  ]);
  const counts = { new: 0, reviewing: 0, resolved: 0, rejected: 0 };
  for (const { _id, count } of rows) counts[wordFor(_id)] += count;
  return counts;
}

/** Notes by staff and what was decided before, for a case or an approval. */
export async function getHistory(targetId) {
  const [notes, history] = await Promise.all([
    ModerationNote.find({ targetId }).sort({ at: -1 }).limit(100).lean(),
    AuditLog.find({ targetId }).sort({ at: -1 }).limit(50).lean(),
  ]);
  return {
    notes: notes.map((n) => ({ id: String(n._id), by: n.authorName, text: n.text, at: n.at })),
    history: history.map((h) => ({
      id: String(h._id),
      by: h.actorName,
      action: h.action,
      note: h.note ?? null,
      at: h.at,
    })),
  };
}

export async function getCase({ kind, id }, viewer, config) {
  const reports = await Report.find({ kind, targetId: id }).sort({ createdAt: -1 }).limit(100).lean();
  const doc = (await loadReported([{ kind, targetId: id }]))(id);
  if (!reports.length || !doc) throw AppError.notFound('This report is no longer here.');
  const owner = doc[TARGETS[kind].owner];
  const ownerId = owner?._id ?? owner;
  // Who reported is shown only to staff who may see accounts anyway.
  const maySeePeople = can(viewer, 'users.view');
  const ids = maySeePeople ? [ownerId, ...reports.map((r) => r.reporterId)] : [];
  const people = await User.find({ _id: { $in: ids } })
    .select('name status')
    .lean();
  const person = (personId) => {
    const found = people.find(({ _id }) => String(_id) === String(personId));
    return found ? { id: String(found._id), name: found.name, status: found.status ?? 'active' } : null;
  };
  const unsettled = reports.filter(({ status }) => ['open', 'reviewing'].includes(status));
  return {
    id,
    kind,
    module: moduleOf(kind, doc.type) ?? null,
    status: wordFor((unsettled[0] ?? reports[0]).status),
    card: TARGETS[kind].toCard(doc, config),
    name: TARGETS[kind].name(doc),
    contentStatus: doc.status ?? null,
    isHidden: doc.status === HIDDEN,
    owner: person(ownerId),
    reports: reports.map((r) => ({
      id: String(r._id),
      reason: r.reason,
      note: r.note ?? null,
      status: wordFor(r.status),
      at: r.createdAt,
      reporter: person(r.reporterId),
    })),
    ...(await getHistory(id)),
  };
}

/** Moves every report about one thing to a status. Settled ones move only when the case is opened again. */
export async function settleCase({ kind, id }, { status, note }, admin) {
  const from = status === 'reviewing' ? { $ne: 'reviewing' } : { $in: ['open', 'reviewing'] };
  const doc = await TARGETS[kind].Model.findById(id).lean();
  const { matchedCount } = await Report.updateMany({ kind, targetId: id, status: from }, { status });
  if (!matchedCount) throw AppError.notFound('This is no longer here, or someone has already dealt with it.');
  await recordAudit(admin, {
    action: `report.${status}`,
    targetKind: kind,
    targetId: id,
    targetName: doc && TARGETS[kind].name(doc),
    targetUserId: doc?.[TARGETS[kind].owner],
    note,
  });
}

export async function addNote(targetId, text, author) {
  await ModerationNote.create({ targetId, text, authorId: author._id, authorName: author.name });
  return getHistory(targetId);
}
