import { REVIEW } from '../../db/fields.js';
import { Event } from '../events/event.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Broadcast } from './broadcast.model.js';

const DAY = 24 * 60 * 60 * 1000;
const DUPLICATE_KEY = 11000;
const MODELS = { event: Event, promotion: Promotion };

let onQueued = () => {};
/** The broadcaster asks to be told at once; without one, news waits in the database. */
export const whenQueued = (listener) => {
  onQueued = listener;
};
export const wakeBroadcaster = () => onQueued();

/** Whether it is new: the same key is never queued twice. */
async function queue(key, job) {
  try {
    const { upsertedCount } = await Broadcast.updateOne({ key }, { $setOnInsert: job }, { upsert: true });
    return upsertedCount > 0;
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) throw err; // the same news from another request
    return false;
  }
}

/** When and where it is: a change to these is worth telling everyone about. */
const factsOf = ({ startsAt, endsAt, venue, locality }) => ({
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
  venue,
  locality,
});
const same = (a, b) => Object.keys(a).every((name) => a[name] === b?.[name]);

async function queueReminder(event, now) {
  const runAt = new Date(event.startsAt - DAY);
  if (runAt <= now) return; // the news itself comes on the last day
  await queue(`${event._id}:reminder:${event.startsAt.getTime()}`, {
    type: 'event',
    reason: 'reminder',
    kind: 'event',
    targetId: event._id,
    facts: factsOf(event),
    runAt,
  });
}

async function queueEvent(event, now) {
  const base = { type: 'event', kind: 'event', targetId: event._id, facts: factsOf(event), runAt: now };
  const told = await Broadcast.findOne({ targetId: event._id, reason: { $ne: 'reminder' } })
    .sort({ createdAt: -1 })
    .lean();
  let outcome = 'nothing sent, people were already told';
  if (!told) {
    if (await queue(`${event._id}:new`, { ...base, reason: 'new' })) outcome = 'notification queued';
  } else if (told.status === 'queued') {
    await Broadcast.updateOne({ _id: told._id }, { facts: base.facts });
    outcome = 'its notification is still queued';
  } else if (!same(base.facts, told.facts)) {
    const key = `${event._id}:changed:${event.updatedAt.getTime()}`;
    if (await queue(key, { ...base, reason: 'changed' })) outcome = 'new time or place, notification queued';
  }
  console.log(`Event …${String(event._id).slice(-6)} is published: ${outcome}`);
  await queueReminder(event, now);
}

const queuePromotion = (doc, now) =>
  queue(`${doc._id}:new`, {
    type: doc.placement === 'offer' ? 'offer' : 'promotion',
    kind: 'promotion',
    targetId: doc._id,
    reason: 'new',
    runAt: new Date(Math.max(now, doc.startsAt)), // nobody can open it before its first day
  });

/**
 * Call after something may have become visible to everyone, or changed while it was. It only looks at events,
 * offers and promotions, tells nobody twice, and never fails or holds up what it is called from.
 */
export async function notifyPublished(kind, id) {
  if (!MODELS[kind]) return;
  try {
    const now = new Date();
    const doc = await MODELS[kind].findOne({ _id: id, status: REVIEW.APPROVED, endsAt: { $gt: now } }).lean();
    if (!doc) return;
    await (kind === 'event' ? queueEvent : queuePromotion)(doc, now);
    wakeBroadcaster();
  } catch (err) {
    console.error('News not queued:', err.message);
  }
}

/**
 * The first time this version starts on a database: what was already published is not news. Without this, the next
 * edit of an old event would announce it as a new one.
 */
export async function markOldNews() {
  if (await Broadcast.exists({ kind: { $in: Object.keys(MODELS) } })) return;
  const now = new Date();
  for (const [kind, Model] of Object.entries(MODELS)) {
    const docs = await Model.find({ status: REVIEW.APPROVED, endsAt: { $gt: now } })
      .select('startsAt endsAt venue locality placement')
      .lean();
    for (const doc of docs) {
      const isEvent = kind === 'event';
      await queue(`${doc._id}:new`, {
        type: isEvent ? 'event' : doc.placement === 'offer' ? 'offer' : 'promotion',
        kind,
        targetId: doc._id,
        reason: 'new',
        ...(isEvent && { facts: factsOf(doc) }),
        status: 'done',
        runAt: now,
        finishedAt: now,
      });
      if (isEvent) await queueReminder(doc, now);
    }
  }
}
