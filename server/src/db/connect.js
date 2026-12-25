import mongoose from 'mongoose';
import '../modules/access/role.model.js';
import '../modules/analytics/analytics.model.js';
import '../modules/announcements/announcement.model.js';
import '../modules/audit/audit.model.js';
import '../modules/auth/session.model.js';
import '../modules/events/event.model.js';
import '../modules/favourites/favourite.model.js';
import '../modules/jobs/job.model.js';
import '../modules/jobs/jobApplication.model.js';
import '../modules/listings/listing.model.js';
import '../modules/moderation/note.model.js';
import '../modules/notifications/broadcast.model.js';
import '../modules/notifications/notification.model.js';
import '../modules/notifications/preferences.model.js';
import '../modules/notifications/pushDevice.model.js';
import '../modules/places/place.model.js';
import '../modules/posts/comment.model.js';
import '../modules/posts/post.model.js';
import '../modules/posts/postLike.model.js';
import '../modules/promotions/promotion.model.js';
import '../modules/providers/providerLike.model.js';
import '../modules/providers/providerReview.model.js';
import '../modules/reports/report.model.js';
import '../modules/settings/settings.model.js';
import '../modules/streetfood/streetFood.model.js';
import '../modules/users/user.model.js';

/** Connects and waits for every index: "one account per email" must hold before the first request. */
export async function connect(uri, options = {}) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000, ...options });
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
