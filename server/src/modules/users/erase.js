import { SUPER_ADMIN } from '../access/permissions.js';
import { ActiveDay } from '../analytics/analytics.model.js';
import { PasswordReset } from '../auth/passwordReset.model.js';
import { endAllSessions } from '../auth/sessions.js';
import { forgetContent } from '../content/forget.js';
import { KIND_NAMES, KINDS } from '../content/kinds.js';
import { dropPhotos } from '../content/photos.js';
import { Favourite } from '../favourites/favourite.model.js';
import { JobApplication } from '../jobs/jobApplication.model.js';
import { Notification } from '../notifications/notification.model.js';
import { NotificationPreferences } from '../notifications/preferences.model.js';
import { PushDevice } from '../notifications/pushDevice.model.js';
import { Comment } from '../posts/comment.model.js';
import { Post } from '../posts/post.model.js';
import { PostLike } from '../posts/postLike.model.js';
import { forgetCustomers } from '../providers/engagement.service.js';
import { Report } from '../reports/report.model.js';
import { deletePhotos } from '../uploads/cloudinary.js';
import { AppError } from '../../utils/AppError.js';
import { Block } from './block.model.js';
import { ROLES, User } from './user.model.js';

/** Active Super Admins. The platform must always keep one, or nobody could give out access again. */
export const countSuperAdmins = () =>
  User.countDocuments({ role: SUPER_ADMIN, status: { $ne: 'suspended' } });

/**
 * Changes an account, and puts it back if that left no active Super Admin: two of them removing each other at the
 * same moment would both pass a check made beforehand.
 */
export async function keepingOneSuperAdmin(user, change, undo) {
  await change();
  if (user.role === SUPER_ADMIN && (await countSuperAdmins()) === 0) {
    await undo();
    throw AppError.conflict('This is the last active Super Admin, so it stays as it is.');
  }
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

/** Removes the account and everything it published. There is no way back. Whoever calls this has checked who asks. */
export async function eraseAccount(user, config) {
  const id = user._id;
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
  const [liked, commented, comments] = await Promise.all([
    PostLike.distinct('postId', { userId: id }),
    Comment.distinct('postId', { authorId: id }),
    Comment.distinct('_id', { authorId: id }),
  ]);
  await Promise.all([
    PostLike.deleteMany({ userId: id }),
    Comment.deleteMany({ authorId: id }),
    ...[Favourite, Notification, NotificationPreferences, PushDevice, PasswordReset, ActiveDay].map((Model) =>
      Model.deleteMany({ userId: id }),
    ),
    Block.deleteMany({ $or: [{ userId: id }, { blockedId: id }] }),
    Report.deleteMany({ reporterId: id }),
    JobApplication.deleteMany({ applicantId: id }),
    forgetContent(id),
    forgetContent({ $in: comments }),
  ]);
  await recount(new Set([...liked, ...commented].map(String)));
  await forgetCustomers([id]);
  await User.deleteOne({ _id: id }); // last, so a failure above can be tried again
  await deletePhotos(config, [user.avatarId]);
  await dropPhotos(config, photos);
}
