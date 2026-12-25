import { AppError } from '../../utils/AppError.js';
import { getPage } from '../../utils/pages.js';
import { can } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { Broadcast } from '../notifications/broadcast.model.js';
import { Notification } from '../notifications/notification.model.js';
import { wakeBroadcaster } from '../notifications/publish.js';
import { deletePhotos, largePhotos, ownsPhoto } from '../uploads/cloudinary.js';
import { User } from '../users/user.model.js';
import { Announcement } from './announcement.model.js';
import { audienceFilter } from './audience.js';

const DAY = 24 * 60 * 60 * 1000;
/** However many administrators there are, members get at most this many a day. */
export const MOST_PER_DAY = 5;
const TYPE = 'announcement';
const NEWEST = { createdAt: -1, _id: -1 };

const gone = () => AppError.notFound('This announcement is no longer here.');
const audited = (doc) => ({ targetKind: TYPE, targetId: doc._id, targetName: doc.title });

/** What members read. */
const toMessage = (doc, config) => ({
  id: String(doc._id),
  title: doc.title,
  body: doc.body,
  type: doc.type ?? 'general',
  priority: doc.priority ?? 'normal',
  photos: largePhotos(config, doc.photoIds ?? []),
  actionText: doc.actionText ?? null,
  actionUrl: doc.actionUrl ?? null,
  sentAt: doc.sentAt ?? null,
});

/** The same with what only administrators see. `delivery` is null for one sent before pushes were counted. */
const toView = (doc, config, numbers) => {
  const { job, read = 0, shown = 0 } = numbers ?? {};
  return {
    ...toMessage(doc, config),
    audience: {
      kind: doc.audience.kind,
      role: doc.audience.role ?? null,
      locality: doc.audience.locality ?? null,
      userIds: doc.audience.userIds?.map(String) ?? [],
    },
    status: doc.status,
    isArchived: Boolean(doc.isArchived),
    createdBy: doc.createdByName,
    createdAt: doc.createdAt,
    sentBy: doc.sentByName ?? null,
    recipients: job ? job.recipients : doc.recipients,
    read,
    delivery: job
      ? {
          finishedAt: job.finishedAt ?? null,
          push: {
            devices: job.push.devices,
            accepted: job.push.accepted,
            failed: job.push.failed,
            unknown: job.push.unknown,
            /** People, not devices: one of theirs told us that it showed the message. */
            shown,
          },
        }
      : null,
  };
};

/** For each announcement: how far its broadcast is, how many have read it, and how many saw a push message. */
async function numbersOf(docs) {
  const targetId = { $in: docs.map(({ _id }) => _id) };
  const [jobs, rows] = await Promise.all([
    Broadcast.find({ targetId, kind: TYPE }).lean(),
    Notification.aggregate([
      { $match: { targetId, type: TYPE } },
      {
        $group: {
          _id: '$targetId',
          read: { $sum: { $cond: ['$isRead', 1, 0] } },
          shown: { $sum: { $cond: [{ $gt: ['$shownAt', null] }, 1, 0] } },
        },
      },
    ]),
  ]);
  const jobOf = new Map(jobs.map((job) => [String(job.targetId), job]));
  const rowOf = new Map(rows.map((row) => [String(row._id), row]));
  return ({ _id }) => ({
    job: jobOf.get(String(_id)),
    read: rowOf.get(String(_id))?.read,
    shown: rowOf.get(String(_id))?.shown,
  });
}

export async function listAnnouncements({ page, view }, config) {
  const filter = { isArchived: view === 'archived' ? true : { $ne: true } };
  const { docs, meta } = await getPage(Announcement.find(filter).sort(NEWEST), page);
  const numbers = await numbersOf(docs);
  return { data: docs.map((doc) => toView(doc, config, numbers(doc))), meta };
}

export async function getAnnouncement(id, config) {
  const doc = await Announcement.findById(id).lean();
  if (!doc) throw gone();
  return toView(doc, config, (await numbersOf([doc]))(doc));
}

/** For a member: one that was sent to them or to everyone, and has not been withdrawn. */
export async function readAnnouncement(id, user, config) {
  const doc = await Announcement.findById(id).lean();
  const isOut = ['sending', 'sent', 'failed'].includes(doc?.status);
  const mayRead =
    isOut &&
    (doc.audience.kind === 'everyone' ||
      can(user, 'announcements.view') ||
      (await Notification.exists({ userId: user._id, type: TYPE, targetId: id })));
  if (!mayRead) throw gone();
  return toMessage(doc, config);
}

/** How many people a choice would reach, to show before sending. */
export const countAudience = (audience, admin) => User.countDocuments(audienceFilter(audience, admin._id));

function assertMayUse(photoIds, admin, kept = []) {
  if (!photoIds.every((photo) => kept.includes(photo) || ownsPhoto(photo, TYPE, admin._id)))
    throw AppError.invalid('Choose photos you uploaded.');
}

export async function createAnnouncement(input, admin, config) {
  assertMayUse(input.photoIds, admin);
  const doc = await Announcement.create({ ...input, createdBy: admin._id, createdByName: admin.name });
  await recordAudit(admin, { action: 'announcement.create', ...audited(doc) });
  return toView(doc, config);
}

export async function updateAnnouncement(id, input, admin, config) {
  const before = await Announcement.findOne({ _id: id, status: 'draft' }).lean();
  const refuse = () => AppError.conflict('Only a draft can be changed.');
  if (!before) throw refuse();
  const kept = before.photoIds ?? [];
  assertMayUse(input.photoIds, admin, kept);
  const { actionText, actionUrl, ...rest } = input;
  const action = actionUrl ? { $set: { ...rest, actionText, actionUrl } } : { $set: rest };
  if (!actionUrl) action.$unset = { actionText: 1, actionUrl: 1 };
  const doc = await Announcement.findOneAndUpdate({ _id: id, status: 'draft' }, action, {
    returnDocument: 'after',
  }).lean();
  if (!doc) throw refuse();
  await deletePhotos(
    config,
    kept.filter((photo) => !input.photoIds.includes(photo)),
  );
  return toView(doc, config);
}

/** Puts it in the broadcaster's queue. One that stopped half-way goes on after the last person who has it. */
async function queueAnnouncement(id) {
  await Broadcast.updateOne(
    { key: `announcement:${id}` },
    {
      $set: { status: 'queued', runAt: new Date(), attempts: 0 },
      $unset: { finishedAt: 1, error: 1 },
      $setOnInsert: { type: TYPE, kind: TYPE, targetId: id, reason: 'new' },
    },
    { upsert: true },
  );
  wakeBroadcaster();
}

/**
 * Sends a draft once: the first request to claim it wins, so a double press cannot send it twice. It answers at
 * once; the broadcaster does the work and says when it is done.
 */
export async function sendAnnouncement(id, admin, settings, config) {
  if (!settings.announcements) throw AppError.forbidden('Announcements are switched off in the settings.');
  const recent = await Announcement.countDocuments({
    _id: { $ne: id },
    sentAt: { $gt: new Date(Date.now() - DAY) },
  });
  if (recent >= MOST_PER_DAY) {
    throw new AppError(429, 'too_many', `At most ${MOST_PER_DAY} announcements can be sent in 24 hours.`);
  }
  const before = await Announcement.findOneAndUpdate(
    { _id: id, status: { $in: ['draft', 'failed'] } },
    { status: 'sending', sentAt: new Date(), sentBy: admin._id, sentByName: admin.name },
  ).lean();
  if (!before) {
    if (!(await Announcement.exists({ _id: id }))) throw gone();
    throw AppError.conflict('This announcement has already been sent.');
  }
  try {
    await queueAnnouncement(id);
  } catch (err) {
    await Announcement.updateOne({ _id: id, status: 'sending' }, { status: before.status });
    throw err;
  }
  await recordAudit(admin, {
    action: 'announcement.send',
    ...audited(before),
    detail: { audience: before.audience.kind, priority: before.priority ?? 'normal' },
  });
  return getAnnouncement(id, config);
}

/** At the start: one whose server stopped between claiming it and putting it in the queue. */
export async function resumeAnnouncements() {
  const sending = await Announcement.find({ status: 'sending' }).select('_id').lean();
  for (const { _id } of sending) {
    if (!(await Broadcast.exists({ key: `announcement:${_id}` }))) await queueAnnouncement(_id);
  }
}

/** Takes an announcement out of everyone's list, and stops one that is still on its way. */
export async function withdrawAnnouncement(id, admin, config) {
  const doc = await Announcement.findOneAndUpdate(
    { _id: id, status: { $in: ['sending', 'sent', 'failed'] } },
    { status: 'withdrawn' },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw AppError.conflict('Only a sent announcement can be withdrawn.');
  await Notification.deleteMany({ targetId: id, type: TYPE });
  await recordAudit(admin, { action: 'announcement.withdraw', ...audited(doc) });
  return getAnnouncement(id, config);
}

/** Out of the administrators' list, or back in it. Members who have it keep it. */
export async function archiveAnnouncement(id, isArchived, admin, config) {
  const doc = await Announcement.findOneAndUpdate(
    { _id: id, status: { $in: ['sent', 'failed', 'withdrawn'] } },
    { isArchived },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw AppError.conflict('Only an announcement that was sent can be archived.');
  const action = isArchived ? 'announcement.archive' : 'announcement.unarchive';
  await recordAudit(admin, { action, ...audited(doc) });
  return getAnnouncement(id, config);
}

export async function deleteDraft(id, admin, config) {
  const doc = await Announcement.findOneAndDelete({ _id: id, status: 'draft' }).lean();
  if (!doc) throw AppError.conflict('Only a draft can be deleted.');
  await deletePhotos(config, doc.photoIds ?? []);
  await recordAudit(admin, { action: 'announcement.delete', ...audited(doc) });
}
