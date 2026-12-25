import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { toPage } from '../../utils/pages.js';
import { can } from '../access/access.js';
import { contentPermission, MODULE_NAMES, MODULES, moduleOf } from '../access/permissions.js';
import { KINDS } from '../content/kinds.js';
import { photoUrl } from '../uploads/cloudinary.js';
import { User } from '../users/user.model.js';
import { countByStatus } from './metrics.service.js';

const QUEUES = ['place', 'stall', 'job', 'event', 'promotion', 'listing'];

export const approvableBy = (admin) =>
  MODULE_NAMES.filter(
    (name) => QUEUES.includes(MODULES[name].kind) && can(admin, contentPermission(name, 'approve')),
  );

/** One queue over all their collections, joined and sorted by the database. Longest waiting first. */
export async function listApprovals({ page, status, module }, admin, config) {
  const mine = approvableBy(admin);
  if (!mine.length || (module && !mine.includes(module))) throw AppError.forbidden();
  const chosen = module ? [module] : mine;
  const branches = QUEUES.flatMap((kind) => {
    const names = chosen.filter((name) => MODULES[name].kind === kind);
    if (!names.length) return [];
    const { Model, live } = KINDS[kind];
    const types = names.map((name) => MODULES[name].type).filter(Boolean);
    const match = { status: status === REVIEW.APPROVED ? live : status };
    if (types.length) match.type = { $in: types };
    // Listings mostly go live unchecked; here "approved" means somebody approved it.
    if (kind === 'listing' && status === REVIEW.APPROVED) match.reviewedAt = { $gt: new Date(0) };
    const fields = {
      kind: { $literal: kind },
      type: 1,
      name: { $ifNull: ['$name', '$title'] },
      about: { $ifNull: ['$description', '$subtitle'] },
      locality: 1,
      photo: { $first: '$photoIds' },
      ownerId: 1,
      updatedAt: 1,
      reviewedAt: 1,
      reviewNote: 1,
    };
    return [{ coll: Model.collection.name, Model, pipeline: [{ $match: match }, { $project: fields }] }];
  });
  const [head, ...rest] = branches;
  const { skip, limit, slice } = toPage(page);
  const rows = await head.Model.aggregate([
    ...head.pipeline,
    ...rest.map(({ coll, pipeline }) => ({ $unionWith: { coll, pipeline } })),
    {
      $sort: status === REVIEW.PENDING ? { updatedAt: 1, _id: 1 } : { reviewedAt: -1, updatedAt: -1, _id: 1 },
    },
    { $skip: skip },
    { $limit: limit },
  ]);
  const { docs, meta } = slice(rows);
  const owners = await User.find({ _id: { $in: docs.map(({ ownerId }) => ownerId) } })
    .select('name')
    .lean();
  const nameOf = new Map(owners.map(({ _id, name }) => [String(_id), name]));
  const data = docs.map((doc) => ({
    id: String(doc._id),
    kind: doc.kind,
    module: moduleOf(doc.kind, doc.type),
    name: doc.name,
    about: doc.about?.slice(0, 200) ?? null,
    locality: doc.locality ?? null,
    imageUrl: photoUrl(config, doc.photo, { width: 240, height: 240 }),
    owner: { id: String(doc.ownerId), name: nameOf.get(String(doc.ownerId)) ?? 'Deleted account' },
    version: doc.updatedAt,
    waitingSince: doc.updatedAt,
    reviewedAt: doc.reviewedAt ?? null,
    note: doc.reviewNote ?? null,
  }));
  return { data, meta: { ...meta, counts: await countByStatus(chosen), modules: mine } };
}
