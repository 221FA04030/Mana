import { REVIEW } from '../../db/fields.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { dayInTenali } from '../../utils/tenaliTime.js';
import { DayCount } from '../analytics/analytics.model.js';
import { refuseCopy } from '../review/copies.js';
import { reviewedContent } from '../review/review.service.js';
import { StreetFoodListing } from './streetFood.model.js';
import { NOT_ON_STALL_CARDS, toStall, toStallCard } from './streetFood.view.js';

const DAY = 24 * 60 * 60 * 1000;
const POPULAR_DAYS = 30;
const MOST_POPULAR = 10;
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_low: { priceFrom: 1, _id: -1 },
  price_high: { priceFrom: -1, _id: -1 },
};

/** What an edit clears when the form leaves it empty. */
export const STALL_OPTIONAL = [
  'vendorName',
  'description',
  'items',
  'priceFrom',
  'priceTo',
  'phone',
  'hours',
];

const content = reviewedContent({
  Model: StreetFoodListing,
  noun: 'stall',
  toCard: toStallCard,
  toView: toStall,
  optional: STALL_OPTIONAL,
});

export const streetFood = {
  ...content,

  list({ page, q, category, locality, maxPrice, sort }, config) {
    const price = {
      ...(sort.startsWith('price') && { $gt: 0 }), // a stall with no price has no position in this order
      ...(maxPrice !== undefined && { $lte: maxPrice }),
    };
    const filter = {
      status: REVIEW.APPROVED,
      ...wordFilter(q, WORD_FIELDS.stall),
      ...(category && { category }),
      ...(locality && { locality }),
      ...(Object.keys(price).length && { priceFrom: price }),
    };
    const found = StreetFoodListing.find(filter).select(NOT_ON_STALL_CARDS).sort(SORTS[sort]);
    return content.cards(found, page, config);
  },

  /** The stalls people really opened most in the last month. Empty when none was opened. */
  async popular(config, now = new Date()) {
    const since = dayInTenali(new Date(now - POPULAR_DAYS * DAY));
    const found = await DayCount.aggregate([
      { $match: { type: 'view', day: { $gte: since }, key: /^stall:/ } },
      { $group: { _id: '$key', count: { $sum: '$count' } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: MOST_POPULAR * 3 }, // some may be hidden or deleted since
      { $set: { id: { $toObjectId: { $last: { $split: ['$_id', ':'] } } } } },
      {
        $lookup: {
          from: StreetFoodListing.collection.name,
          localField: 'id',
          foreignField: '_id',
          as: 'stall',
        },
      },
      { $unwind: '$stall' },
      { $match: { 'stall.status': REVIEW.APPROVED } },
      { $limit: MOST_POPULAR },
      { $replaceRoot: { newRoot: '$stall' } },
    ]);
    return found.map((doc) => toStallCard(doc, config));
  },

  async create(input, owner, config) {
    const { name, locality } = input;
    await refuseCopy(
      StreetFoodListing,
      { ownerId: owner._id, name, locality },
      'You have already added this stall. You can edit it in My Activity.',
    );
    return content.create(input, owner, config);
  },
};
