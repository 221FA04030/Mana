import { Favourite } from '../favourites/favourite.model.js';
import { JobApplication } from '../jobs/jobApplication.model.js';
import { Broadcast } from '../notifications/broadcast.model.js';
import { Notification } from '../notifications/notification.model.js';
import { ModerationNote } from '../moderation/note.model.js';
import { ProviderLike } from '../providers/providerLike.model.js';
import { ProviderReview } from '../providers/providerReview.model.js';
import { Report } from '../reports/report.model.js';

/** After something is deleted: nothing may keep pointing at it. */
export const forgetContent = (targetId) =>
  Promise.all([
    ...[Broadcast, Favourite, ModerationNote, Notification, Report].map((Model) =>
      Model.deleteMany({ targetId }),
    ),
    ...[ProviderLike, ProviderReview].map((Model) => Model.deleteMany({ providerId: targetId })),
    JobApplication.deleteMany({ jobId: targetId }),
  ]);
