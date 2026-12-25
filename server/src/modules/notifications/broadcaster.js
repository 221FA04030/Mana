import { Announcement } from '../announcements/announcement.model.js';
import { audienceFilter } from '../announcements/audience.js';
import { Session } from '../auth/session.model.js';
import { Favourite } from '../favourites/favourite.model.js';
import { User } from '../users/user.model.js';
import { Broadcast } from './broadcast.model.js';
import { readNews } from './news.js';
import { Notification } from './notification.model.js';
import { NotificationPreferences, PREFERENCE_OF, toPreferences } from './preferences.model.js';
import { whenQueued } from './publish.js';
import { PushDevice } from './pushDevice.model.js';

const MINUTE = 60_000;
const BATCH = 500;
const LEASE_MS = 5 * MINUTE;
const RETRY_AFTER = [1, 5, 15, 60].map((minutes) => minutes * MINUTE);
const DUPLICATE_KEY = 11000;
const PUSH_LIVES_S = 24 * 60 * 60; // a phone that was off for longer is not told late

/** The next people to tell, in order of id, and the id to go on after. Never more than one batch in memory. */
async function nextPeople(job, news) {
  const after = job.lastUserId && { $gt: job.lastUserId };
  if (job.reason === 'reminder') {
    // Everyone heard of the event when it was new. Only those who saved it are reminded.
    const saved = await Favourite.find({ targetId: job.targetId, ...(after && { userId: after }) })
      .sort({ userId: 1 })
      .limit(BATCH)
      .select('userId')
      .lean();
    const ids = saved.map(({ userId }) => userId);
    const active = await User.find({ _id: { $in: ids }, status: { $ne: 'suspended' } })
      .select('_id')
      .lean();
    return { ids: active.map(({ _id }) => _id), last: ids.at(-1) };
  }
  const who = news.audience
    ? audienceFilter(news.audience, news.senderId)
    : { ...(news.leaveOut && { _id: { $ne: news.leaveOut } }), status: { $ne: 'suspended' } };
  const people = await User.find(after ? { $and: [who, { _id: after }] } : who)
    .sort({ _id: 1 })
    .limit(BATCH)
    .select('_id')
    .lean();
  return { ids: people.map(({ _id }) => _id), last: people.at(-1)?._id };
}

/** Puts the news in each person's list. Doing it again changes nothing for those who have it already. */
async function save({ type, kind, targetId, reason, startedAt: at }, ids) {
  if (!ids.length) return;
  const change = { $set: { kind, reason, at, isRead: false }, $unset: { shownAt: 1 } };
  const writes = ids.map((userId) => ({
    updateOne: { filter: { userId, type, targetId, at: { $lt: at } }, update: change, upsert: true },
  }));
  try {
    await Notification.bulkWrite(writes, { ordered: false });
  } catch (err) {
    // Someone who has this very news does not match, and the unique index refuses a second copy.
    const problems = [err.writeErrors ?? []].flat();
    if (!problems.length || problems.some(({ code }) => code !== DUPLICATE_KEY)) throw err;
  }
}

function toMessage({ type, targetId, reason }, news, { fcmToken, app, language }) {
  const words = news.words(language);
  const priority = news.priority ?? 'normal';
  const about = {
    type,
    reason,
    targetId: String(targetId),
    ...(type === 'event' && { eventId: String(targetId), eventTitle: news.name }),
    notificationType: `${type}_${reason}`,
    url: news.url,
    priority,
  };
  if (app === 'android') {
    return {
      token: fcmToken,
      // Android shows it by itself, also when the app is closed, but not while the app is on the screen.
      notification: words,
      data: about,
      android: {
        priority: 'high', // people see every one of these; a sleeping phone may hold back anything less
        ttl: PUSH_LIVES_S * 1000,
        notification: { channelId: 'news', tag: `${type}:${targetId}` }, // later news takes its place
      },
    };
  }
  return {
    token: fcmToken,
    // Data only: push-sw.js decides how it looks, and shows nothing while the site itself is on the screen.
    data: { ...words, ...about },
    webpush: { headers: { TTL: String(PUSH_LIVES_S), Urgency: priority === 'urgent' ? 'high' : 'normal' } },
  };
}

const NOTHING = { devices: 0, accepted: 0, failed: 0, unknown: 0 };

async function pushTo(push, job, news, ids, told) {
  const about = `Push ${job.type} …${String(job.targetId).slice(-6)}`;
  if (!push) {
    console.warn(`${about}: ${told} people, no push because Firebase is not set up`);
    return NOTHING;
  }
  if (!ids.length) {
    console.log(`${about}: ${told} people, none has push turned on`);
    return NOTHING;
  }
  const found = await PushDevice.find({ userId: { $in: ids }, enabled: true }).lean();
  const sessions = await Session.find({
    _id: { $in: found.map(({ sessionId }) => sessionId) },
    expiresAt: { $gt: new Date() },
  })
    .select('_id')
    .lean();
  const live = new Set(sessions.map(({ _id }) => String(_id)));
  const isLive = ({ sessionId }) => live.has(String(sessionId));
  const devices = found.filter(isLive);
  const results = await push.send(devices.map((device) => toMessage(job, news, device)));
  const gone = [
    ...found.filter((device) => !isLive(device)), // signed out there
    ...devices.filter((_, i) => results[i] === 'gone'),
  ];
  if (gone.length) {
    await PushDevice.deleteMany({ _id: { $in: gone.map(({ _id }) => _id) } });
    console.log(`${about}: forgot ${gone.length} devices that signed out or whose token is no longer valid`);
  }
  const count = (...names) => results.filter((result) => names.includes(result)).length;
  const pushed = {
    devices: devices.length,
    accepted: count('accepted'),
    failed: count('failed', 'gone'),
    unknown: count('unknown'),
  };
  console.log(`${about}: ${told} people, ${ids.length} want push, ${JSON.stringify(pushed)}`);
  return pushed;
}

/**
 * Tells people about everything in the Broadcast collection, a batch at a time and apart from any request. `emit(ids,
 * news)` reaches people who have the app open; `push` may be null. A batch counts once it is finished, so a crash
 * repeats at most one batch: nobody gets a second line in their list, and a repeated push replaces the first.
 */
export function createBroadcaster({ push = null, emit = () => {} } = {}) {
  let running = null;
  let isAsked = false;
  let isStopping = false;
  let timer;

  /** One server at a time works on a broadcast, for as long as it keeps saying so. */
  async function claim() {
    const now = new Date();
    const job = await Broadcast.findOneAndUpdate(
      { runAt: { $lte: now }, $or: [{ status: 'queued' }, { status: 'running', leaseUntil: { $lt: now } }] },
      { status: 'running', leaseUntil: new Date(now.getTime() + LEASE_MS) },
      { sort: { runAt: 1 }, returnDocument: 'after' },
    ).lean();
    if (!job || job.startedAt) return job;
    // Fixed at the first start: it is how a repeated batch is recognised.
    await Broadcast.updateOne({ _id: job._id }, { startedAt: now });
    return { ...job, startedAt: now };
  }

  /** Saves a step, unless another server has taken over meanwhile. */
  async function step(job, change) {
    const mine = { _id: job._id, status: 'running', leaseUntil: job.leaseUntil };
    const saved = await Broadcast.findOneAndUpdate(mine, change, { returnDocument: 'after' }).lean();
    if (!saved) throw Object.assign(new Error('Another server took over'), { isTakenOver: true });
    return saved;
  }

  async function cancel(job) {
    if (job.kind !== 'announcement') {
      await Broadcast.deleteOne({ _id: job._id }); // if it is published again, it is news again
      return;
    }
    await step(job, { status: 'cancelled', finishedAt: new Date() });
    await Notification.deleteMany({ targetId: job.targetId, type: job.type }); // a batch may have crossed it
  }

  async function finish(job) {
    const done = await step(job, { status: 'done', finishedAt: new Date(), $unset: { error: 1 } });
    if (job.kind === 'announcement') {
      const sent = { status: 'sent', recipients: done.recipients };
      await Announcement.updateOne({ _id: job.targetId, status: 'sending' }, sent);
    }
  }

  async function sendAll(claimed) {
    let job = claimed;
    const wanted = PREFERENCE_OF[job.type];
    while (!isStopping) {
      const news = await readNews(job);
      if (!news) return cancel(job);
      const { ids, last } = await nextPeople(job, news);
      if (!last) return finish(job);

      const stored = await NotificationPreferences.find({ userId: { $in: ids } }).lean();
      const byPerson = new Map(stored.map((doc) => [String(doc.userId), doc]));
      const people = ids
        .map((id) => ({ id, ...toPreferences(byPerson.get(String(id))) }))
        .filter((one) => !wanted || one[wanted]);
      const told = people.map(({ id }) => id);

      await save(job, told); // first of all: whatever happens next, it is in their list
      emit(told, {
        type: job.type,
        reason: job.reason,
        title: news.name,
        url: news.url,
        priority: news.priority ?? 'normal',
      });
      const pushed = await pushTo(
        push,
        job,
        news,
        people.filter(({ pushEnabled }) => pushEnabled).map(({ id }) => id),
        told.length,
      );
      job = await step(job, {
        $set: { lastUserId: last, attempts: 0, leaseUntil: new Date(Date.now() + LEASE_MS) },
        $inc: {
          recipients: told.length,
          ...Object.fromEntries(Object.entries(pushed).map(([name, value]) => [`push.${name}`, value])),
        },
      });
    }
    return step(job, { status: 'queued', $unset: { leaseUntil: 1 } }); // the next start goes on from here
  }

  async function fail(job, err) {
    if (err.isTakenOver) return;
    console.error(`Broadcast ${job.key} stopped:`, err);
    const { attempts } = await Broadcast.findById(job._id).select('attempts').lean();
    const delay = RETRY_AFTER[attempts];
    const error = String(err.message).slice(0, 300);
    await Broadcast.updateOne(
      { _id: job._id },
      delay
        ? { status: 'queued', runAt: new Date(Date.now() + delay), error, $inc: { attempts: 1 } }
        : { status: 'failed', finishedAt: new Date(), error },
    );
    if (!delay && job.kind === 'announcement')
      await Announcement.updateOne({ _id: job.targetId, status: 'sending' }, { status: 'failed' });
  }

  async function work() {
    do {
      isAsked = false;
      for (let job = await claim(); job; job = isStopping ? null : await claim()) {
        try {
          await sendAll(job);
        } catch (err) {
          await fail(job, err);
        }
      }
    } while (isAsked && !isStopping);
  }

  /** Works until nothing is due. Asked again meanwhile, it looks once more before it stops. */
  function run() {
    isAsked = true;
    if (isStopping) return Promise.resolve();
    running ??= work()
      .catch((err) => console.error('Broadcasts not read:', err.message)) // the next minute tries again
      .finally(() => {
        running = null;
      });
    return running;
  }

  return {
    run,
    start() {
      whenQueued(run);
      timer = setInterval(run, MINUTE); // for reminders, first days of offers, and second tries
      timer.unref();
      return run();
    },
    /** Finishes the batch it is on. */
    async stop() {
      isStopping = true;
      whenQueued(() => {});
      clearInterval(timer);
      await running;
    },
  };
}
