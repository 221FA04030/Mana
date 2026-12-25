import { Notification } from './notification.model.js';

/** News must never undo or fail the action it is about, so problems are only logged. */
const quietly = (work) => work.catch((err) => console.error('Notification not saved:', err.message));

/** Someone liked, commented or applied. Until it is read, more people join the same notification. */
export function notifyActivity({ type, kind, targetId, ownerId, actorId }) {
  if (String(ownerId) === String(actorId)) return undefined;
  const key = { userId: ownerId, type, targetId };
  const at = new Date();
  const save = async () => {
    // Leaving the person out first puts them last, where the latest name is read from.
    const others = await Notification.findOneAndUpdate(
      { ...key, isRead: false },
      { $pull: { actorIds: actorId } },
    );
    if (others) return Notification.updateOne(key, { $push: { actorIds: actorId }, $set: { at } });
    return Notification.updateOne(key, { kind, actorIds: [actorId], at, isRead: false }, { upsert: true });
  };
  return quietly(save());
}

/** An admin decided about something. The admin is not named. */
export function notifyDecision({ kind, targetId, ownerId, actorId, outcome, note }) {
  if (String(ownerId) === String(actorId)) return undefined;
  const change = { $set: { kind, outcome, at: new Date(), isRead: false } };
  if (note) change.$set.note = note;
  else change.$unset = { note: 1 };
  const key = { userId: ownerId, type: 'decision', targetId };
  return quietly(Notification.updateOne(key, change, { upsert: true }).exec());
}
