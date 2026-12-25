import { REVIEW } from '../../db/fields.js';
import { Event } from '../events/event.model.js';
import { toEventCard } from '../events/event.view.js';
import { isOpenJob, Job, openJobs } from '../jobs/job.model.js';
import { toJobCard } from '../jobs/job.view.js';
import { Listing } from '../listings/listing.model.js';
import { toListingCard } from '../listings/listing.view.js';
import { Place } from '../places/place.model.js';
import { toPlaceCard } from '../places/place.view.js';
import { Post } from '../posts/post.model.js';
import { toPostCard } from '../posts/post.view.js';
import { Promotion } from '../promotions/promotion.model.js';
import { toPromotionCard } from '../promotions/promotion.view.js';
import { StreetFoodListing } from '../streetfood/streetFood.model.js';
import { toStallCard } from '../streetfood/streetFood.view.js';
import { AUTHOR_FIELDS } from '../users/user.view.js';

export const HIDDEN = 'hidden';

/** Everything people publish, for features that treat it alike: saving, reporting, notifying, searching. */
export const KINDS = {
  post: { Model: Post, owner: 'authorId', live: 'published', toCard: toPostCard, name: (d) => d.text },
  listing: { Model: Listing, owner: 'ownerId', live: 'active', toCard: toListingCard, name: (d) => d.title },
  place: { Model: Place, owner: 'ownerId', live: REVIEW.APPROVED, toCard: toPlaceCard, name: (d) => d.name },
  event: { Model: Event, owner: 'ownerId', live: REVIEW.APPROVED, toCard: toEventCard, name: (d) => d.name },
  promotion: {
    Model: Promotion,
    owner: 'ownerId',
    live: REVIEW.APPROVED,
    toCard: toPromotionCard,
    name: (d) => d.title,
  },
  job: { Model: Job, owner: 'ownerId', live: REVIEW.APPROVED, toCard: toJobCard, name: (d) => d.title },
  stall: {
    Model: StreetFoodListing,
    owner: 'ownerId',
    live: REVIEW.APPROVED,
    toCard: toStallCard,
    name: (d) => d.name,
  },
};
/** Leaves out events that are over, promotions that are not running and jobs nobody can apply for. */
export function currentOnly(kind, now) {
  if (kind === 'event') return { endsAt: { $gt: now } };
  if (kind === 'promotion') return { startsAt: { $lte: now }, endsAt: { $gt: now } };
  if (kind === 'job') return openJobs(now);
  return {};
}
/** Whether something approved is over: its last day has passed, or the job was closed. */
export function isOver(kind, doc, now = new Date()) {
  if (kind === 'job') return !isOpenJob(doc, now);
  return ['event', 'promotion'].includes(kind) && doc.endsAt <= now;
}

export const KIND_NAMES = Object.freeze(Object.keys(KINDS));

/** Runs a query for cards; a post's card needs its author, and one whose author is gone is left out. */
export async function findDocs(kind, query) {
  if (kind !== 'post') return query.lean();
  const posts = await query.populate({ path: 'authorId', select: AUTHOR_FIELDS }).lean();
  return posts.filter((post) => post.authorId);
}

/** Loads a mixed list of { kind, targetId } in one query per kind. Answers a lookup by targetId. */
export async function loadTargets(refs) {
  const found = new Map();
  await Promise.all(
    KIND_NAMES.map(async (kind) => {
      const ids = refs.filter((ref) => ref.kind === kind).map((ref) => ref.targetId);
      if (!ids.length) return;
      const docs = await findDocs(kind, KINDS[kind].Model.find({ _id: { $in: ids } }));
      for (const doc of docs) found.set(String(doc._id), doc);
    }),
  );
  return (targetId) => found.get(String(targetId));
}
