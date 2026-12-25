import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { isOwner, mayRemove } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { Place } from '../places/place.model.js';
import { AUTHOR_FIELDS, toAuthor } from '../users/user.view.js';
import { ProviderLike } from './providerLike.model.js';
import { ProviderReview } from './providerReview.model.js';
import { STARS, starField, toSummary } from './stats.js';

const CUSTOMER = { path: 'customerId', select: AUTHOR_FIELDS };
const NEWEST = { createdAt: -1, _id: -1 };
const DUPLICATE_KEY = 11000;
const gone = () => AppError.notFound('This service is no longer here.');
const reviewGone = () => AppError.notFound('This review is no longer here.');

async function findLive(id) {
  const provider = await Place.findOne({ _id: id, type: 'service', status: REVIEW.APPROVED }).lean();
  if (!provider) throw gone();
  return provider;
}

/** Nobody can lift their own place in the list. */
async function findForCustomer(id, user) {
  const provider = await findLive(id);
  if (isOwner(user, provider.ownerId)) throw AppError.forbidden('You cannot rate or like your own service.');
  return provider;
}

/**
 * Every change is one atomic step that adds or takes away, so people rating at the same moment never undo each
 * other. `timestamps: false`: an admin's decision depends on when the provider was last edited, which this is not.
 */
async function change(providerId, update) {
  const options = { returnDocument: 'after', timestamps: false };
  const provider = await Place.findByIdAndUpdate(providerId, update, options).lean();
  if (!provider) throw gone();
  return provider;
}
const counted = (rating, by) => ({
  reviewCount: by,
  reviewSum: rating * by,
  [`stars.${starField(rating)}`]: by,
});

const toReview = (d, config, { viewer, provider }) => ({
  id: String(d._id),
  rating: d.rating,
  text: d.text ?? null,
  createdAt: d.createdAt,
  updatedAt: d.updatedAt,
  author: toAuthor(d.customerId, config),
  isMine: isOwner(viewer, d.customerId._id),
  canDelete: mayRemove(viewer, d.customerId._id, 'place', provider),
});

/* Likes */

/** The ids of those of `ids` that this person likes. */
async function likedAmong(viewer, ids) {
  if (!viewer || !ids.length) return new Set();
  const likes = await ProviderLike.find({ customerId: viewer._id, providerId: { $in: ids } })
    .select('providerId')
    .lean();
  return new Set(likes.map(({ providerId }) => String(providerId)));
}

/** Says on each service's card whether this person likes it, with one query for the whole list. */
export async function withLikes(cards, viewer) {
  const services = cards.filter(({ type }) => type === 'service').map(({ id }) => id);
  if (!viewer || !services.length) return cards;
  const liked = await likedAmong(viewer, services);
  return cards.map((card) => (card.type === 'service' ? { ...card, likedByMe: liked.has(card.id) } : card));
}

export async function getLike(id, user) {
  const { likeCount = 0 } = await findLive(id);
  return { likedByMe: (await likedAmong(user, [id])).has(id), likeCount };
}

/** True when the like is new, false when it was already there. */
const addLike = (like) =>
  ProviderLike.create(like).then(
    () => true,
    (err) => {
      if (err.code === DUPLICATE_KEY) return false;
      throw err;
    },
  );

/** The count moves only when a like is really added or removed, so double taps are harmless. */
export async function setLike(id, user, liked) {
  const provider = await findForCustomer(id, user);
  const like = { providerId: provider._id, customerId: user._id };
  let by = 0;
  if (liked && (await addLike(like))) by = 1;
  if (!liked) by = -(await ProviderLike.deleteOne(like)).deletedCount;
  const { likeCount = 0 } = by ? await change(id, { $inc: { likeCount: by } }) : await findLive(id);
  return { likedByMe: liked, likeCount };
}

/* Reviews */

export async function listReviews(id, { page }, viewer, config) {
  const provider = await findLive(id);
  const found = ProviderReview.find({ providerId: id }).sort(NEWEST).populate(CUSTOMER);
  const { docs, meta } = await getPage(found, page);
  const data = docs
    .filter((review) => review.customerId) // skips deleted accounts
    .map((review) => toReview(review, config, { viewer, provider }));
  return { data, meta };
}

export const getSummary = async (id) => toSummary(await findLive(id));

/** What a provider's page adds for this person: whether they like it, and their own review. */
export async function engagementOf(provider, viewer, config) {
  const id = String(provider._id);
  const [liked, mine] = await Promise.all([
    likedAmong(viewer, [id]),
    viewer &&
      ProviderReview.findOne({ providerId: provider._id, customerId: viewer._id }).populate(CUSTOMER).lean(),
  ]);
  return {
    likedByMe: liked.has(id),
    myReview: mine?.customerId ? toReview(mine, config, { viewer, provider }) : null,
  };
}

export async function addReview(id, { rating, text }, user, config) {
  const provider = await findForCustomer(id, user);
  let review;
  try {
    review = await ProviderReview.create({ providerId: provider._id, customerId: user._id, rating, text });
  } catch (err) {
    if (err.code !== DUPLICATE_KEY) throw err;
    throw AppError.conflict('You have already reviewed this service. Edit your review instead.');
  }
  await change(id, { $inc: counted(rating, 1), $max: { lastReviewAt: review.createdAt } });
  return toReview({ ...review.toObject(), customerId: user }, config, { viewer: user, provider });
}

/** Only one's own. An edit does not count as a new review, so it cannot be used to look recently reviewed. */
export async function updateReview(id, reviewId, { rating, text }, user, config) {
  const provider = await findForCustomer(id, user);
  const mine = { _id: reviewId, providerId: provider._id, customerId: user._id };
  const before = await ProviderReview.findOneAndUpdate(
    mine,
    text ? { $set: { rating, text } } : { $set: { rating }, $unset: { text: 1 } },
    { runValidators: true, returnDocument: 'before' },
  ).lean();
  if (!before) {
    if (await ProviderReview.exists({ _id: reviewId, providerId: provider._id })) throw AppError.forbidden();
    throw reviewGone();
  }
  if (before.rating !== rating) {
    await change(id, {
      $inc: {
        reviewSum: rating - before.rating,
        [`stars.${starField(before.rating)}`]: -1,
        [`stars.${starField(rating)}`]: 1,
      },
    });
  }
  const after = await ProviderReview.findById(reviewId).populate(CUSTOMER).lean();
  if (!after?.customerId) throw reviewGone();
  return toReview(after, config, { viewer: user, provider });
}

/** By whoever wrote it, or by staff who may delete services. */
export async function deleteReview(id, reviewId, user) {
  const provider = await Place.findOne({ _id: id, type: 'service' }).lean();
  if (!provider) throw gone();
  const review = await ProviderReview.findOne({ _id: reviewId, providerId: provider._id }).lean();
  if (!review) throw reviewGone();
  const isMine = isOwner(user, review.customerId);
  if (!isMine && !canContent(user, 'delete', 'place', provider)) throw AppError.forbidden();
  const removed = await ProviderReview.findOneAndDelete({ _id: reviewId }).lean();
  if (!removed) return; // a second press: already counted
  const latest = await ProviderReview.findOne({ providerId: provider._id }).sort(NEWEST).lean();
  await change(id, {
    $inc: counted(removed.rating, -1),
    ...(latest ? { $set: { lastReviewAt: latest.createdAt } } : { $unset: { lastReviewAt: 1 } }),
  });
  if (!isMine) {
    await recordAudit(user, {
      action: 'review.delete',
      targetKind: 'place',
      targetId: provider._id,
      targetName: provider.name,
      targetUserId: review.customerId,
    });
  }
}

/** Ids are objects, so a Set would keep the same one twice. */
const once = (ids) => [...new Map(ids.map((id) => [String(id), id])).values()];

/** Counts these providers again from what is stored, after many reviews and likes went at once. */
async function recountProviders(providerIds) {
  for (const _id of providerIds) {
    const [rows, likeCount] = await Promise.all([
      ProviderReview.aggregate([
        { $match: { providerId: _id } },
        { $group: { _id: '$rating', count: { $sum: 1 }, last: { $max: '$createdAt' } } },
      ]),
      ProviderLike.countDocuments({ providerId: _id }),
    ]);
    const countOf = (rating) => rows.find((row) => row._id === rating)?.count ?? 0;
    const last = rows.length ? new Date(Math.max(...rows.map((row) => row.last))) : null;
    await Place.updateOne(
      { _id },
      {
        $set: {
          likeCount,
          reviewCount: STARS.reduce((sum, rating) => sum + countOf(rating), 0),
          reviewSum: STARS.reduce((sum, rating) => sum + rating * countOf(rating), 0),
          stars: Object.fromEntries(STARS.map((rating) => [starField(rating), countOf(rating)])),
          ...(last && { lastReviewAt: last }),
        },
        ...(!last && { $unset: { lastReviewAt: 1 } }),
      },
      { timestamps: false },
    );
  }
}

/** All that have any reviews or likes: for records written anew without them, as the demo seed does. */
export async function recountAll() {
  const rated = await Promise.all([
    ProviderReview.distinct('providerId'),
    ProviderLike.distinct('providerId'),
  ]);
  await recountProviders(once(rated.flat()));
}

/** Takes away everything these people said and liked, when their accounts go. */
export async function forgetCustomers(customerIds) {
  const theirs = { customerId: { $in: customerIds } };
  const touched = await Promise.all([
    ProviderReview.distinct('providerId', theirs),
    ProviderLike.distinct('providerId', theirs),
  ]);
  await Promise.all([ProviderReview.deleteMany(theirs), ProviderLike.deleteMany(theirs)]);
  await recountProviders(once(touched.flat()));
}
