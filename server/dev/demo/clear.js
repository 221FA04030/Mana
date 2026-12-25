import mongoose from 'mongoose';
import { ActiveDay } from '../../src/modules/analytics/analytics.model.js';
import { ModerationNote } from '../../src/modules/moderation/note.model.js';
import { Session } from '../../src/modules/auth/session.model.js';
import { Event } from '../../src/modules/events/event.model.js';
import { Favourite } from '../../src/modules/favourites/favourite.model.js';
import { Job } from '../../src/modules/jobs/job.model.js';
import { JobApplication } from '../../src/modules/jobs/jobApplication.model.js';
import { Listing } from '../../src/modules/listings/listing.model.js';
import { Notification } from '../../src/modules/notifications/notification.model.js';
import { Place } from '../../src/modules/places/place.model.js';
import { Comment } from '../../src/modules/posts/comment.model.js';
import { Post } from '../../src/modules/posts/post.model.js';
import { PostLike } from '../../src/modules/posts/postLike.model.js';
import { Promotion } from '../../src/modules/promotions/promotion.model.js';
import { forgetCustomers } from '../../src/modules/providers/engagement.service.js';
import { ProviderLike } from '../../src/modules/providers/providerLike.model.js';
import { ProviderReview } from '../../src/modules/providers/providerReview.model.js';
import { Report } from '../../src/modules/reports/report.model.js';
import { StreetFoodListing } from '../../src/modules/streetfood/streetFood.model.js';
import { User } from '../../src/modules/users/user.model.js';
import { assertDemoDatabase } from './database.js';
import { recount } from './seed.js';

const idsOf = async (Model, filter) => (await Model.find(filter).select('_id').lean()).map(({ _id }) => _id);

/**
 * Removes the demo people, what they published (from the seed, or by someone trying the site as them), and
 * what hangs on it, as deleting it on the site would. Accounts people made themselves, and what those
 * accounts published, stay. Answers how many of each were removed.
 */
export async function clearDemo() {
  await assertDemoDatabase(mongoose.connection);
  const people = await idsOf(User, { isSample: true });
  const removed = {};
  const remove = async (Model, filter) => {
    const { deletedCount } = await Model.deleteMany(filter);
    removed[Model.collection.name] = (removed[Model.collection.name] ?? 0) + deletedCount;
  };

  const content = [];
  for (const [Model, owner] of [
    [Post, 'authorId'],
    [Listing, 'ownerId'],
    [Place, 'ownerId'],
    [StreetFoodListing, 'ownerId'],
    [Job, 'ownerId'],
    [Event, 'ownerId'],
    [Promotion, 'ownerId'],
  ]) {
    const ids = await idsOf(Model, { $or: [{ isSample: true }, { [owner]: { $in: people } }] });
    content.push(...ids);
    await remove(Model, { _id: { $in: ids } });
  }

  const gone = { $in: content };
  const byThem = { $in: people };
  await remove(PostLike, { $or: [{ postId: gone }, { userId: byThem }] });
  await remove(Comment, { $or: [{ postId: gone }, { authorId: byThem }] });
  await remove(Favourite, { $or: [{ targetId: gone }, { userId: byThem }] });
  await remove(Notification, { $or: [{ targetId: gone }, { userId: byThem }, { actorIds: byThem }] });
  await remove(Report, { $or: [{ targetId: gone }, { reporterId: byThem }] });
  await remove(ModerationNote, { $or: [{ targetId: gone }, { authorId: byThem }] });
  await remove(JobApplication, { $or: [{ jobId: gone }, { applicantId: byThem }] });
  await remove(ProviderLike, { providerId: gone });
  await remove(ProviderReview, { providerId: gone });
  await forgetCustomers(people);
  await remove(ActiveDay, { userId: byThem });
  await remove(Session, { userId: byThem });
  // Last: if anything above stops half way, the demo accounts still mark this as the demo database.
  await remove(User, { _id: byThem });
  await recount({}); // demo people may have liked or commented on posts that stay
  return removed;
}
