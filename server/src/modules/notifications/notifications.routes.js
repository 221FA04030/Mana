import { Router } from 'express';
import { z } from 'zod';
import { Announcement } from '../announcements/announcement.model.js';
import { validBody, validQuery } from '../../middleware/validate.js';
import { getPage, pageField } from '../../utils/pages.js';
import { requireUser } from '../auth/sessions.js';
import { KINDS, loadTargets } from '../content/kinds.js';
import { User } from '../users/user.model.js';
import { toAuthor } from '../users/user.view.js';
import { Notification } from './notification.model.js';

/** The messages from Mana Tenali among these notifications, by id. */
async function announcementsOf(notifications) {
  const ids = notifications.filter((n) => n.type === 'announcement').map((n) => n.targetId);
  const found = ids.length ? await Announcement.find({ _id: { $in: ids } }).lean() : [];
  return new Map(found.map((doc) => [String(doc._id), doc]));
}

const toAnnouncementNews = (n, { title, body }) => ({
  id: String(n._id),
  type: n.type,
  kind: n.kind,
  targetId: String(n.targetId),
  targetName: title,
  canOpen: false,
  actor: null,
  others: 0,
  outcome: null,
  note: body,
  at: n.at,
  isNew: !n.isRead,
});

const readBody = z.strictObject({ until: z.iso.datetime() });

async function latestActors(notifications) {
  const ids = notifications.map((n) => n.actorIds.at(-1)).filter(Boolean);
  const users = await User.find({ _id: { $in: ids } })
    .select('name avatarId')
    .lean();
  const byId = new Map(users.map((user) => [String(user._id), user]));
  return (id) => byId.get(String(id));
}

export function notificationsRoutes({ config }) {
  const router = Router();
  router.use(requireUser);

  router.get('/', validQuery(z.object(pageField)), async (req, res) => {
    const mine = Notification.find({ userId: req.user._id }).sort({ at: -1, _id: -1 });
    const { docs, meta } = await getPage(mine, req.valid.query.page);
    const [targetOf, actorOf, announcements] = await Promise.all([
      loadTargets(docs),
      latestActors(docs),
      announcementsOf(docs),
    ]);
    const data = docs.flatMap((n) => {
      const announcement = announcements.get(String(n.targetId));
      if (announcement) return [toAnnouncementNews(n, announcement)];
      const target = targetOf(n.targetId);
      if (!target) return [];
      const actor = actorOf(n.actorIds.at(-1));
      const isLive = target.status === KINDS[n.kind].live;
      return [
        {
          id: String(n._id),
          type: n.type,
          kind: n.kind,
          targetId: String(n.targetId),
          targetName: KINDS[n.kind].name(target).slice(0, 80),
          /** A hidden post has no page, even for its author. */
          canOpen: isLive || n.kind !== 'post',
          actor: actor ? toAuthor(actor, config) : null,
          others: Math.max(n.actorIds.length - 1, 0),
          outcome: n.outcome ?? null,
          note: n.note ?? null,
          at: n.at,
          isNew: !n.isRead,
        },
      ];
    });
    res.json({ data, meta });
  });

  router.get('/unread', async (req, res) => {
    const count = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    res.json({ data: { count } });
  });

  /** Marks what the person has seen; anything newer than `until` stays new. */
  router.post('/read', validBody(readBody), async (req, res) => {
    const seen = { userId: req.user._id, isRead: false, at: { $lte: new Date(req.valid.body.until) } };
    await Notification.updateMany(seen, { isRead: true });
    res.status(204).end();
  });

  return router;
}
