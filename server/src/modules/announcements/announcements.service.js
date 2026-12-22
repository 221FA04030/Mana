import mongoose from 'mongoose';
import { AppError } from '../../utils/AppError.js';
import { getPage } from '../../utils/pages.js';
import { recordAudit } from '../audit/audit.js';
import { Notification } from '../notifications/notification.model.js';
import { User } from '../users/user.model.js';
import { Announcement } from './announcement.model.js';

const DAY = 24 * 60 * 60 * 1000;
/** However many administrators there are, members get at most this many a day. */
export const MOST_PER_DAY = 5;
const TYPE = 'announcement';

const gone = () => AppError.notFound('This announcement is no longer here.');

/** Suspended accounts get nothing: they could not read it. */
function audienceFilter({ kind, role, locality, userIds }) {
  const chosen = {
    everyone: {},
    role: { role },
    locality: { locality },
    people: { _id: { $in: userIds ?? [] } },
  }[kind];
  return { ...chosen, status: { $ne: 'suspended' } };
}

const toView = (doc, reach) => ({
  id: String(doc._id),
  title: doc.title,
  body: doc.body,
  audience: {
    kind: doc.audience.kind,
    role: doc.audience.role ?? null,
    locality: doc.audience.locality ?? null,
    userIds: doc.audience.userIds?.map(String) ?? [],
  },
  status: doc.status,
  createdBy: doc.createdByName,
  createdAt: doc.createdAt,
  sentAt: doc.sentAt ?? null,
  recipients: doc.recipients,
  read: reach?.get(String(doc._id)) ?? 0,
});

/** How many recipients have opened their notifications since each announcement arrived. */
async function readCounts(docs) {
  const rows = await Notification.aggregate([
    { $match: { targetId: { $in: docs.map(({ _id }) => _id) }, type: TYPE, isRead: true } },
    { $group: { _id: '$targetId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map(({ _id, count }) => [String(_id), count]));
}

export async function listAnnouncements({ page }) {
  const { docs, meta } = await getPage(Announcement.find().sort({ createdAt: -1, _id: -1 }), page);
  const reach = await readCounts(docs);
  return { data: docs.map((doc) => toView(doc, reach)), meta };
}

/** How many people a choice would reach, to show before sending. */
export const countAudience = (audience) => User.countDocuments(audienceFilter(audience));

export async function createAnnouncement(input, admin) {
  const doc = await Announcement.create({ ...input, createdBy: admin._id, createdByName: admin.name });
  await recordAudit(admin, {
    action: 'announcement.create',
    targetKind: TYPE,
    targetId: doc._id,
    targetName: doc.title,
  });
  return toView(doc);
}

export async function updateAnnouncement(id, input) {
  const doc = await Announcement.findOneAndUpdate({ _id: id, status: 'draft' }, input, {
    returnDocument: 'after',
  }).lean();
  if (!doc) throw AppError.conflict('Only a draft can be changed.');
  return toView(doc);
}

/** Sends a draft once: the first request to claim it wins, so a double press cannot send it twice. */
export async function sendAnnouncement(id, admin, settings) {
  if (!settings.announcements) throw AppError.forbidden('Announcements are switched off in the settings.');
  const recent = await Announcement.countDocuments({ sentAt: { $gt: new Date(Date.now() - DAY) } });
  if (recent >= MOST_PER_DAY) {
    throw new AppError(429, 'too_many', `At most ${MOST_PER_DAY} announcements can be sent in 24 hours.`);
  }
  const at = new Date();
  const claimed = await Announcement.findOneAndUpdate(
    { _id: id, status: 'draft' },
    { status: 'sending', sentAt: at },
  ).lean();
  if (!claimed) {
    if (!(await Announcement.exists({ _id: id }))) throw gone();
    throw AppError.conflict('This announcement has already been sent.');
  }
  try {
    // The database writes one notification per person by itself; nobody is loaded here.
    const filter = User.find(audienceFilter(claimed.audience)).cast(User);
    await User.aggregate([
      { $match: filter },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          type: { $literal: TYPE },
          kind: { $literal: TYPE },
          targetId: { $literal: new mongoose.Types.ObjectId(String(id)) },
          actorIds: { $literal: [] },
          at: { $literal: at },
          isRead: { $literal: false },
        },
      },
      {
        $merge: {
          into: Notification.collection.name,
          on: ['userId', 'type', 'targetId'],
          whenMatched: 'keepExisting',
        },
      },
    ]);
  } catch (err) {
    // Whoever has it already keeps one copy when it is sent again.
    await Announcement.updateOne({ _id: id }, { status: 'draft', $unset: { sentAt: 1 } });
    throw err;
  }
  const recipients = await Notification.countDocuments({ targetId: id, type: TYPE });
  const sent = { status: 'sent', recipients };
  const doc = await Announcement.findByIdAndUpdate(id, sent, { returnDocument: 'after' }).lean();
  await recordAudit(admin, {
    action: 'announcement.send',
    targetKind: TYPE,
    targetId: doc._id,
    targetName: doc.title,
    detail: { audience: doc.audience.kind, recipients },
  });
  return toView(doc);
}

/** Takes a sent announcement out of everyone's list. */
export async function withdrawAnnouncement(id, admin) {
  const doc = await Announcement.findOneAndUpdate(
    { _id: id, status: 'sent' },
    { status: 'withdrawn' },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw AppError.conflict('Only a sent announcement can be withdrawn.');
  await Notification.deleteMany({ targetId: id, type: TYPE });
  await recordAudit(admin, {
    action: 'announcement.withdraw',
    targetKind: TYPE,
    targetId: doc._id,
    targetName: doc.title,
  });
  return toView(doc);
}

export async function deleteDraft(id, admin) {
  const doc = await Announcement.findOneAndDelete({ _id: id, status: 'draft' }).lean();
  if (!doc) throw AppError.conflict('Only a draft can be deleted.');
  await recordAudit(admin, {
    action: 'announcement.delete',
    targetKind: TYPE,
    targetId: doc._id,
    targetName: doc.title,
  });
}
