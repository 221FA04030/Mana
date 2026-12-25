import { Router } from 'express';
import { z } from 'zod';
import { validBody, validIds, validQuery, objectId } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { getPage, pageField } from '../../utils/pages.js';
import { Announcement } from '../announcements/announcement.model.js';
import { readAnnouncement } from '../announcements/announcements.service.js';
import { requireUser } from '../auth/sessions.js';
import { KINDS, loadTargets } from '../content/kinds.js';
import { NEWS_TYPES, Notification } from './notification.model.js';
import { NotificationPreferences, PREFERENCES, toPreferences } from './preferences.model.js';
import { PushDevice, registerDevice } from './pushDevice.model.js';

/** The messages from Mana Tenali among these notifications, by id. */
async function announcementsOf(notifications) {
  const ids = notifications.filter((n) => n.type === 'announcement').map((n) => n.targetId);
  const found = ids.length ? await Announcement.find({ _id: { $in: ids } }).lean() : [];
  return new Map(found.map((doc) => [String(doc._id), doc]));
}

/** What every line has. Without a `title`, what it was about is not public at the moment. */
const toNews = (n, more) => ({
  id: String(n._id),
  type: n.type,
  kind: n.kind,
  targetId: String(n.targetId),
  reason: n.reason ?? 'new',
  title: null,
  message: null,
  priority: 'normal',
  startsAt: null,
  canOpen: false,
  at: n.at,
  isNew: !n.isRead,
  ...more,
});

const PREVIEW = 200;
const announcementNews = (doc) => ({
  title: doc.title,
  message: doc.body.length > PREVIEW ? `${doc.body.slice(0, PREVIEW).trimEnd()}…` : doc.body,
  priority: doc.priority ?? 'normal',
  canOpen: true,
});

function contentNews(kind, doc) {
  if (doc?.status !== KINDS[kind].live) return {};
  return {
    title: KINDS[kind].name(doc),
    message: kind === 'event' ? doc.venue : [doc.businessName, doc.subtitle].filter(Boolean).join(' · '),
    startsAt: kind === 'event' ? doc.startsAt : null,
    canOpen: true,
  };
}

const untilBody = z.strictObject({ until: z.iso.datetime() });
const preferencesBody = z.strictObject(
  Object.fromEntries(PREFERENCES.map((name) => [name, z.boolean().optional()])),
);
const token = z
  .string()
  .min(20)
  .max(4096)
  .regex(/^[\w:.%-]+$/, 'Not a device token');
const deviceBody = z.strictObject({
  token,
  app: z.enum(['web', 'android']).default('web'),
  platform: z.string().trim().max(60).optional(),
  language: z.enum(['en', 'te']).default('en'),
});
/** What push-sw.js says from a device. It knows what the message was about, not the notification's own id. */
const reportBody = z.strictObject({
  type: z.enum(NEWS_TYPES),
  targetId: objectId,
  what: z.enum(['shown', 'opened']),
});

/** TEMPORARY: see phoneState in client/src/features/notifications/androidPush.js. */
const phoneBody = z.strictObject({
  reason: z.enum(['started', 'resumed', 'received', 'pressed']),
  targetId: objectId.optional(),
  version: z.enum(['before 1.3', '1.3 or later']),
  permission: z.enum(['granted', 'denied', 'prompt', 'prompt-with-rationale', 'unknown']),
  isOn: z.boolean().nullable(),
  importance: z.number().int().min(0).max(5).nullable(),
  tray: z
    .array(
      z
        .string()
        .max(60)
        .regex(/^[\w:. -]*$/),
    )
    .max(10)
    .nullable(),
});

export function notificationsRoutes({ config }) {
  const router = Router();
  router.use(requireUser);
  const withId = validIds('id');
  /** Only ever the person's own. Lines of the kinds there once were stay out of sight until they expire. */
  const mine = (req, more) => ({ userId: req.user._id, type: { $in: NEWS_TYPES }, ...more });
  const until = (req) => ({ at: { $lte: new Date(req.valid.body.until) } });
  const done = (res) => res.status(204).end();

  router.get('/', validQuery(z.object(pageField)), async (req, res) => {
    const query = Notification.find(mine(req)).sort({ at: -1, _id: -1 });
    const { docs, meta } = await getPage(query, req.valid.query.page);
    const [targetOf, announcements] = await Promise.all([loadTargets(docs), announcementsOf(docs)]);
    const data = docs.map((n) => {
      if (n.type !== 'announcement') return toNews(n, contentNews(n.kind, targetOf(n.targetId)));
      const doc = announcements.get(String(n.targetId));
      return toNews(n, doc && announcementNews(doc));
    });
    res.json({ data, meta });
  });

  router.get('/unread', async (req, res) => {
    res.json({ data: { count: await Notification.countDocuments(mine(req, { isRead: false })) } });
  });

  /** Everything up to `until` counts as read; what came after the page was loaded stays new. */
  router.post('/read', validBody(untilBody), async (req, res) => {
    await Notification.updateMany(mine(req, { isRead: false, ...until(req) }), { isRead: true });
    done(res);
  });
  router.post('/clear', validBody(untilBody), async (req, res) => {
    await Notification.deleteMany({ userId: req.user._id, ...until(req) });
    done(res);
  });

  const preferencesOf = async (userId) => {
    const stored = await NotificationPreferences.findOne({ userId }).lean();
    return { ...toPreferences(stored), ...pushFor(stored) };
  };
  const pushFor = (stored) => ({
    /** The Android app asks those who never chose. */
    pushChosen: typeof stored?.pushEnabled === 'boolean',
    /** What a browser needs to sign up for push messages. All of it is public; null when Firebase is not set up. */
    hasPush: Boolean(config.firebase),
    pushSetup: config.firebase?.web
      ? { config: config.firebase.web, vapidKey: config.firebase.vapidKey }
      : null,
  });
  router.get('/preferences', async (req, res) => {
    res.json({ data: await preferencesOf(req.user._id) });
  });
  router.patch('/preferences', validBody(preferencesBody), async (req, res) => {
    const userId = req.user._id;
    await NotificationPreferences.updateOne({ userId }, { $set: req.valid.body }, { upsert: true });
    res.json({ data: await preferencesOf(userId) });
  });

  router.post('/devices', validBody(deviceBody), async (req, res) => {
    if (!config.firebase) throw AppError.unavailable('Push notifications are not available yet.');
    await registerDevice(req.valid.body, req);
    const { app, token: address } = req.valid.body;
    console.log(`Push device registered: ${app} …${address.slice(-6)}, user …${req.user.id.slice(-6)}`);
    done(res);
  });
  router.delete('/devices', validBody(z.strictObject({ token })), async (req, res) => {
    await PushDevice.deleteOne({ fcmToken: req.valid.body.token, userId: req.user._id });
    done(res);
  });
  router.post('/push-report', validBody(reportBody), async (req, res) => {
    const { type, targetId, what } = req.valid.body;
    const line = { userId: req.user._id, type, targetId };
    // The Android app hears of a message shown while it was hidden only when it is pressed.
    await Notification.updateOne({ ...line, shownAt: null }, { shownAt: new Date() });
    if (what === 'opened') await Notification.updateOne(line, { isRead: true });
    done(res);
  });

  router.post('/phone-report', validBody(phoneBody), (req, res) => {
    const { targetId, ...state } = req.valid.body;
    const about = targetId ? ` …${targetId.slice(-6)}` : '';
    console.log(`Push phone report, user …${req.user.id.slice(-6)}${about}: ${JSON.stringify(state)}`);
    done(res);
  });

  router.get('/announcements/:id', withId, async (req, res) => {
    res.json({ data: await readAnnouncement(req.valid.params.id, req.user, config) });
  });

  router.post('/:id/read', withId, async (req, res) => {
    await Notification.updateOne(mine(req, { _id: req.valid.params.id }), { isRead: true });
    done(res);
  });
  router.delete('/:id', withId, async (req, res) => {
    await Notification.deleteOne(mine(req, { _id: req.valid.params.id }));
    done(res);
  });

  return router;
}
