import { REVIEW } from '../../db/fields.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { Place } from '../places/place.model.js';
import { ENOUGH_REVIEWS } from './stats.js';

/** How much each part counts in the recommended order. Every part is between 0 and 1. */
const WEIGHTS = { quality: 0.5, confidence: 0.25, likes: 0.15, recency: 0.1 };
/** After this many days without a new review, recency counts half as much. */
const HALF_LIFE_DAYS = 90;
const DAY = 24 * 60 * 60 * 1000;

const LIVE = { type: 'service', status: REVIEW.APPROVED };
const orZero = (field) => ({ $ifNull: [`$${field}`, 0] });
/** "Electrician" and "electrician " are one category. */
const CATEGORY = { $toLower: { $trim: { input: '$category' } } };

/** Per category: the average of all its reviews (C), and the most likes one provider in it has. */
const categoryStats = () =>
  Place.aggregate([
    { $match: LIVE },
    {
      $group: {
        _id: CATEGORY,
        sum: { $sum: orZero('reviewSum') },
        count: { $sum: orZero('reviewCount') },
        mostLikes: { $max: orZero('likeCount') },
      },
    },
  ]);

/**
 * The recommended score, worked out by the database:
 * - quality: the Bayesian average (v × R + m × C) / (v + m), so one five-star review does not beat hundreds of good ones
 * - confidence: v / (v + m)
 * - likes: against the most liked in the category, on a log scale
 * - recency: halves with every HALF_LIFE_DAYS since the last review
 * v × R is simply the sum of the ratings. `now` is a whole day, so the order holds still from page to page.
 */
function scoreStages(stats, now) {
  const weigh = { $add: ['$reviewCount', ENOUGH_REVIEWS] };
  const mean = {
    $cond: [{ $gt: ['$_group.count', 0] }, { $divide: ['$_group.sum', '$_group.count'] }, 1],
  };
  const bayesian = {
    $divide: [{ $add: ['$reviewSum', { $multiply: [ENOUGH_REVIEWS, mean] }] }, weigh],
  };
  const days = { $max: [0, { $divide: [{ $subtract: [now, '$lastReviewAt'] }, DAY] }] };
  const isReviewed = { $gt: ['$reviewCount', 0] };
  const ifReviewed = (value) => ({ $cond: [isReviewed, value, 0] });
  const parts = {
    quality: ifReviewed({ $divide: [{ $subtract: [bayesian, 1] }, 4] }),
    confidence: { $divide: ['$reviewCount', weigh] },
    likes: {
      $cond: [
        { $gt: ['$_group.mostLikes', 0] },
        {
          $min: [
            1,
            { $divide: [{ $ln: { $add: ['$likeCount', 1] } }, { $ln: { $add: ['$_group.mostLikes', 1] } }] },
          ],
        },
        0,
      ],
    },
    recency: {
      $cond: [
        { $and: [isReviewed, { $eq: [{ $type: '$lastReviewAt' }, 'date'] }] },
        { $pow: [0.5, { $divide: [days, HALF_LIFE_DAYS] }] },
        0,
      ],
    },
  };
  return [
    {
      $set: {
        _group: {
          $ifNull: [
            {
              $first: {
                $filter: {
                  input: { $literal: stats },
                  as: 'one',
                  cond: { $eq: ['$$one._id', CATEGORY] },
                },
              },
            },
            { sum: 0, count: 0, mostLikes: 0 },
          ],
        },
      },
    },
    {
      $set: {
        _isReviewed: isReviewed,
        _score: {
          $add: Object.entries(WEIGHTS).map(([part, weight]) => ({ $multiply: [weight, parts[part]] })),
        },
      },
    },
  ];
}

/** Each ends with _id, so no two providers ever swap places between pages. */
const SORTS = {
  /** People without a single review come after everyone who has one; among them, the liked and the newest first. */
  recommended: { _isReviewed: -1, _score: -1, reviewCount: -1, lastReviewAt: -1, _id: -1 },
  rating: { _average: -1, reviewCount: -1, lastReviewAt: -1, _id: -1 },
  reviews: { reviewCount: -1, _average: -1, _id: -1 },
  likes: { likeCount: -1, reviewCount: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
};
export const PROVIDER_SORTS = Object.freeze(Object.keys(SORTS));

/**
 * Approved providers in the wanted order, as plain documents. Approval is what makes someone eligible; it adds
 * nothing to their score.
 */
export async function findProviders(
  { q, locality, category, minRating, newOnly, sort = 'recommended' },
  { skip = 0, limit },
) {
  const filter = { ...LIVE, ...wordFilter(q, WORD_FIELDS.place) };
  if (locality) filter.locality = locality;
  if (category) filter.category = category;
  const order = SORTS[sort] ?? SORTS.recommended;
  const isScored = '_score' in order;
  const today = new Date(Math.floor(Date.now() / DAY) * DAY);
  return Place.aggregate([
    { $match: filter },
    // Providers from before there were reviews have none of these fields.
    {
      $set: {
        reviewCount: orZero('reviewCount'),
        reviewSum: orZero('reviewSum'),
        likeCount: orZero('likeCount'),
      },
    },
    {
      $set: {
        // To one decimal, as the page shows it: "4.5" must pass the 4.5+ filter.
        _average: {
          $cond: [
            { $gt: ['$reviewCount', 0] },
            {
              $divide: [
                {
                  $floor: {
                    $add: [{ $multiply: [{ $divide: ['$reviewSum', '$reviewCount'] }, 10] }, 0.5],
                  },
                },
                10,
              ],
            },
            0,
          ],
        },
      },
    },
    ...(minRating ? [{ $match: { _average: { $gte: minRating } } }] : []),
    ...(newOnly ? [{ $match: { reviewCount: { $lt: ENOUGH_REVIEWS } } }] : []),
    ...(isScored ? scoreStages(await categoryStats(), today) : []),
    { $sort: order },
    { $skip: skip },
    { $limit: limit },
    // What only sorting needed, and what no card shows.
    { $unset: ['_average', '_score', '_isReviewed', '_group', 'description', 'menu', 'reviewNote'] },
  ]);
}
