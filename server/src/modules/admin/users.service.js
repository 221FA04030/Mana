import { AppError } from '../../utils/AppError.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { can, findRole, holdsAll, isSuperAdmin } from '../access/access.js';
import { MEMBER_ROLES, SUPER_ADMIN } from '../access/permissions.js';
import { ActiveDay } from '../analytics/analytics.model.js';
import { ONLINE_MS } from '../analytics/track.js';
import { recordAudit } from '../audit/audit.js';
import { AuditLog } from '../audit/audit.model.js';
import { hashPassword } from '../auth/password.js';
import { Session } from '../auth/session.model.js';
import { endAllSessions } from '../auth/sessions.js';
import { forgetContent } from '../content/forget.js';
import { dropPhotos } from '../content/photos.js';
import { KIND_NAMES, KINDS } from '../content/kinds.js';
import { Favourite } from '../favourites/favourite.model.js';
import { JobApplication } from '../jobs/jobApplication.model.js';
import { Notification } from '../notifications/notification.model.js';
import { NotificationPreferences } from '../notifications/preferences.model.js';
import { PushDevice } from '../notifications/pushDevice.model.js';
import { Comment } from '../posts/comment.model.js';
import { Post } from '../posts/post.model.js';
import { PostLike } from '../posts/postLike.model.js';
import { forgetCustomers } from '../providers/engagement.service.js';
import { closeReports, Report } from '../reports/report.model.js';
import { deletePhotos } from '../uploads/cloudinary.js';
import { ROLES, User } from '../users/user.model.js';
import { toAuthor } from '../users/user.view.js';
import { getTablePage } from './adminPages.js';

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  active: { lastActiveAt: -1, _id: -1 },
};
const DUPLICATE_KEY = 11000;
const gone = () => AppError.notFound('This account is no longer here.');

/** Never a password hash, a Google id or a session: the first two are not even read from the database. */
const toRow = (user, config, now = Date.now()) => ({
  ...toAuthor(user, config),
  email: user.email,
  role: user.role,
  status: user.status ?? 'active',
  isVerified: Boolean(user.isVerified),
  emailVerified: Boolean(user.emailVerified),
  locality: user.locality ?? null,
  createdAt: user.createdAt,
  lastActiveAt: user.lastActiveAt ?? null,
  isOnline: Boolean(user.lastActiveAt && now - user.lastActiveAt < ONLINE_MS),
});

export async function listUsers({ page, q, role, status, verified, joinedFrom, joinedTo, sort }, config) {
  const filter = { ...wordFilter(q, WORD_FIELDS.user) };
  if (role) filter.role = role;
  if (status) filter.status = status === 'active' ? { $ne: 'suspended' } : status;
  if (verified) filter.isVerified = verified === 'yes' ? true : { $ne: true };
  if (joinedFrom || joinedTo) {
    filter.createdAt = { ...(joinedFrom && { $gte: joinedFrom }), ...(joinedTo && { $lte: joinedTo }) };
  }
  const { docs, meta } = await getTablePage(User, filter, { page, sort: SORTS[sort] });
  const posts = await Post.aggregate([
    { $match: { authorId: { $in: docs.map(({ _id }) => _id) } } },
    { $group: { _id: '$authorId', count: { $sum: 1 } } },
  ]);
  const countOf = new Map(posts.map(({ _id, count }) => [String(_id), count]));
  return {
    data: docs.map((user) => ({ ...toRow(user, config), postCount: countOf.get(String(user._id)) ?? 0 })),
    meta,
  };
}

/** What `admin` may do to `user`: the pages show only this, and every change checks it again. */
async function allowed(admin, user) {
  const isSelf = String(admin._id) === String(user._id);
  const role = await findRole(user.role);
  // Nobody touches themselves here, a Super Admin unless they are one, or anyone who may do more than they may.
  const isWithinReach =
    !isSelf &&
    (isSuperAdmin(admin) || (user.role !== SUPER_ADMIN && holdsAll(admin, role?.permissions ?? [])));
  const may = (permission) => isWithinReach && can(admin, permission);
  return {
    update: may('users.update'),
    verify: may('users.verify'),
    suspend: may('users.suspend'),
    delete: may('users.delete'),
    assign: may('roles.assign'),
  };
}

export async function getUser(id, admin, config) {
  const user = await User.findById(id).lean();
  if (!user) throw gone();
  const [role, devices, activeDays, comments, may, ...counts] = await Promise.all([
    findRole(user.role),
    Session.countDocuments({ userId: id, expiresAt: { $gt: new Date() } }),
    ActiveDay.find({ userId: id }).sort({ day: -1 }).limit(30).select('day').lean(),
    Comment.countDocuments({ authorId: id }),
    allowed(admin, user),
    ...KIND_NAMES.map((kind) => KINDS[kind].Model.countDocuments({ [KINDS[kind].owner]: id })),
  ]);
  return {
    ...toRow(user, config),
    roleName: role?.name ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
    suspension: user.status === 'suspended' ? (user.suspension ?? null) : null,
    devices,
    activeDays: activeDays.map(({ day }) => day),
    counts: { ...Object.fromEntries(KIND_NAMES.map((kind, i) => [kind, counts[i]])), comment: comments },
    may,
  };
}

/** What was done to this account and, for staff, what they did. */
export async function getUserHistory(id) {
  const rows = await AuditLog.find({ $or: [{ targetUserId: id }, { actorId: id }] })
    .sort({ at: -1 })
    .limit(50)
    .lean();
  return rows.map((row) => ({
    id: String(row._id),
    by: row.actorName,
    action: row.action,
    targetName: row.targetName ?? null,
    note: row.note ?? null,
    result: row.result,
    at: row.at,
  }));
}

/** Every role this account has been given: by whom, when, and from what to what. */
export async function getRoleHistory(id) {
  const rows = await AuditLog.find({ targetUserId: id, action: 'role.assign', result: 'success' })
    .sort({ at: -1 })
    .limit(50)
    .lean();
  return rows.map(({ _id, actorName, detail, note, at }) => ({
    id: String(_id),
    by: actorName,
    from: detail?.from ?? null,
    to: detail?.to ?? null,
    note: note ?? null,
    at,
  }));
}

async function findFor(id, admin, what) {
  const user = await User.findById(id);
  if (!user) throw gone();
  if (!(await allowed(admin, user))[what]) {
    await recordAudit(admin, { ...targetOf(user), action: `user.${what}`, result: 'denied' });
    throw AppError.forbidden(
      String(admin._id) === String(id)
        ? 'You cannot do this to your own account.'
        : 'Your role cannot change this account.',
    );
  }
  return user;
}
const targetOf = (user) => ({
  targetKind: 'user',
  targetId: user._id,
  targetUserId: user._id,
  targetName: user.name,
});

export async function createUser({ name, email, password, locality }, admin, config) {
  try {
    const user = await User.create({ name, email, locality, passwordHash: await hashPassword(password) });
    await recordAudit(admin, { ...targetOf(user), action: 'user.create' });
    return toRow(user, config);
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) throw err;
    const message = 'An account with this email already exists.';
    throw AppError.conflict(message, [{ field: 'email', message }]);
  }
}

export async function updateUser(id, changes, admin) {
  const user = await findFor(id, admin, 'update');
  const from = Object.fromEntries(Object.keys(changes).map((key) => [key, user[key] ?? null]));
  for (const [field, value] of Object.entries(changes)) user[field] = value ?? undefined;
  await user.save();
  await recordAudit(admin, { ...targetOf(user), action: 'user.update', detail: { from, to: changes } });
}

export async function setVerified(id, isVerified, admin) {
  const user = await findFor(id, admin, 'verify');
  await User.updateOne({ _id: id }, { isVerified });
  await recordAudit(admin, { ...targetOf(user), action: isVerified ? 'user.verify' : 'user.unverify' });
}

/** Active Super Admins. The platform must always keep one, or nobody could give out access again. */
export const countSuperAdmins = () =>
  User.countDocuments({ role: SUPER_ADMIN, status: { $ne: 'suspended' } });

/**
 * Changes an account, and puts it back if that left no active Super Admin: two of them removing each other at the
 * same moment would both pass a check made beforehand.
 */
async function keepingOneSuperAdmin(user, change, undo) {
  await change();
  if (user.role === SUPER_ADMIN && (await countSuperAdmins()) === 0) {
    await undo();
    throw AppError.conflict('This is the last active Super Admin, so it stays as it is.');
  }
}

export async function assignRole(id, roleKey, note, admin) {
  const user = await findFor(id, admin, 'assign');
  const isMember = MEMBER_ROLES.includes(roleKey);
  const role = await findRole(roleKey);
  if (!role && !isMember)
    throw AppError.invalid('Choose a role that exists.', [
      { field: 'role', message: 'Choose a role that exists' },
    ]);
  if (role && (role.key === SUPER_ADMIN ? !isSuperAdmin(admin) : !holdsAll(admin, role.permissions))) {
    await recordAudit(admin, {
      ...targetOf(user),
      action: 'role.assign',
      result: 'denied',
      detail: { to: roleKey },
    });
    throw AppError.forbidden('You cannot give someone more access than you have.');
  }
  const from = user.role;
  if (from === roleKey) return;
  await keepingOneSuperAdmin(
    user,
    () => User.updateOne({ _id: id, role: from }, { role: roleKey }),
    () => User.updateOne({ _id: id }, { role: from }),
  );
  await recordAudit(admin, { ...targetOf(user), action: 'role.assign', note, detail: { from, to: roleKey } });
}

export async function suspendUser(id, reason, admin) {
  const user = await findFor(id, admin, 'suspend');
  if (user.status === 'suspended') throw AppError.conflict('This account is already suspended.');
  const suspension = { reason, at: new Date(), byName: admin.name };
  await keepingOneSuperAdmin(
    user,
    () => User.updateOne({ _id: id }, { status: 'suspended', suspension }),
    () => User.updateOne({ _id: id }, { status: 'active', $unset: { suspension: 1 } }),
  );
  await endAllSessions(id);
  await closeReports(id);
  await recordAudit(admin, { ...targetOf(user), action: 'user.suspend', note: reason });
}

export async function reactivateUser(id, admin) {
  const user = await findFor(id, admin, 'suspend');
  if (user.status !== 'suspended') throw AppError.conflict('This account is not suspended.');
  await User.updateOne({ _id: id }, { status: 'active', $unset: { suspension: 1 } });
  await recordAudit(admin, { ...targetOf(user), action: 'user.reactivate' });
}

export async function signOutUser(id, admin) {
  const user = await findFor(id, admin, 'suspend');
  await endAllSessions(id);
  await recordAudit(admin, { ...targetOf(user), action: 'user.sign_out' });
}

/** After someone's likes and comments are gone, the posts they were on count again. */
async function recount(postIds) {
  for (const _id of postIds) {
    const [likeCount, commentCount] = await Promise.all([
      PostLike.countDocuments({ postId: _id }),
      Comment.countDocuments({ postId: _id }),
    ]);
    await Post.updateOne({ _id }, { likeCount, commentCount }, { timestamps: false });
  }
}

/** Removes the account and everything it published. There is no way back; suspending is the gentle choice. */
export async function deleteUser(id, { email, note }, admin, config) {
  const user = await findFor(id, admin, 'delete');
  if (email !== user.email) {
    const message = "Type the account's email exactly";
    throw AppError.invalid(message, [{ field: 'email', message }]);
  }
  await keepingOneSuperAdmin(
    user,
    () => User.updateOne({ _id: id }, { status: 'suspended', role: ROLES.USER }), // nobody signs in while it goes
    () => User.updateOne({ _id: id }, { status: user.status, role: user.role }),
  );
  await endAllSessions(id);

  const photos = [];
  for (const kind of KIND_NAMES) {
    const { Model, owner } = KINDS[kind];
    for await (const doc of Model.find({ [owner]: id })
      .select('photoIds')
      .lean()
      .cursor()) {
      if (kind === 'post') {
        await PostLike.deleteMany({ postId: doc._id });
        await Comment.deleteMany({ postId: doc._id });
      }
      await Model.deleteOne({ _id: doc._id });
      await forgetContent(doc._id);
      photos.push(...doc.photoIds);
    }
  }
  const touched = await Promise.all([
    PostLike.distinct('postId', { userId: id }),
    Comment.distinct('postId', { authorId: id }),
  ]);
  await Promise.all([
    PostLike.deleteMany({ userId: id }),
    Comment.deleteMany({ authorId: id }),
    Favourite.deleteMany({ userId: id }),
    ...[Notification, NotificationPreferences, PushDevice].map((Model) => Model.deleteMany({ userId: id })),
    Report.deleteMany({ reporterId: id }),
    JobApplication.deleteMany({ applicantId: id }),
    ActiveDay.deleteMany({ userId: id }),
    forgetContent(id),
  ]);
  await recount(new Set(touched.flat().map(String)));
  await forgetCustomers([user._id]);
  await User.deleteOne({ _id: id }); // last, so a failure above can be tried again
  await deletePhotos(config, [user.avatarId]);
  await dropPhotos(config, photos);
  await recordAudit(admin, { ...targetOf(user), action: 'user.delete', note });
}
