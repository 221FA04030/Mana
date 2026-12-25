import { AppError } from '../../utils/AppError.js';
import { Block } from './block.model.js';
import { User } from './user.model.js';
import { AUTHOR_FIELDS, toAuthor } from './user.view.js';

const MOST = 500;

/** The part of a query that leaves out what people `viewer` blocked made. `owner` is the field that says whose it is. */
export async function withoutBlocked(viewer, owner) {
  const ids = viewer ? await Block.distinct('blockedId', { userId: viewer._id }) : [];
  return ids.length ? { [owner]: { $nin: ids } } : {};
}

export const hasBlocked = async (userId, otherId) =>
  Boolean(await Block.exists({ userId, blockedId: otherId }));

/** Someone who was blocked can no longer reach the person who did: no comment, like or phone number. */
export async function assertNotBlockedBy(ownerId, viewer) {
  if (await hasBlocked(ownerId, viewer._id)) throw AppError.forbidden('This person cannot be contacted.');
}

export async function block(user, otherId) {
  if (otherId === String(user._id)) throw AppError.invalid('You cannot block yourself.');
  if (!(await User.exists({ _id: otherId }))) throw AppError.notFound();
  if ((await Block.countDocuments({ userId: user._id })) >= MOST)
    throw AppError.invalid(`You can block at most ${MOST} people.`);
  const pair = { userId: user._id, blockedId: otherId };
  await Block.updateOne(pair, pair, { upsert: true });
}

export const unblock = (user, otherId) => Block.deleteOne({ userId: user._id, blockedId: otherId });

export async function listBlocked(user, config) {
  const found = await Block.find({ userId: user._id })
    .sort({ createdAt: -1 })
    .populate({ path: 'blockedId', select: AUTHOR_FIELDS })
    .lean();
  return found.filter(({ blockedId }) => blockedId).map(({ blockedId }) => toAuthor(blockedId, config));
}
