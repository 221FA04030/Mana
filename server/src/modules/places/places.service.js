import { REVIEW } from '../../db/fields.js';
import { toPage } from '../../utils/pages.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { engagementOf, withLikes } from '../providers/engagement.service.js';
import { findProviders } from '../providers/ranking.js';
import { reviewedContent } from '../review/review.service.js';
import { Place } from './place.model.js';
import { NOT_ON_PLACE_CARDS, toPlace, toPlaceCard } from './place.view.js';

const NEWEST = { createdAt: -1, _id: -1 };
const SORTS = {
  newest: NEWEST,
  rating: { ratingAverage: -1, ratingCount: -1, _id: -1 },
  price_low: { priceFrom: 1, _id: -1 },
  price_high: { priceFrom: -1, _id: -1 },
};
const MOST_CATEGORIES = 12;

const content = reviewedContent({
  Model: Place,
  noun: 'place',
  toCard: toPlaceCard,
  toView: async (doc, config, { viewer }) => ({
    ...toPlace(doc, config),
    ...(doc.type === 'service' && (await engagementOf(doc, viewer, config))),
  }),
  optional: [
    'description',
    'address',
    'hours',
    'phone',
    'knownFor',
    'priceFrom',
    'priceTo',
    'menu',
    'amenities',
    'experienceYears',
  ],
});

/** Services have an order and filters of their own, built on what customers say about them. */
async function listProviders({ page, ...query }, config, viewer) {
  const { skip, limit, slice } = toPage(page);
  const { docs, meta } = slice(await findProviders(query, { skip, limit }));
  return {
    data: await withLikes(
      docs.map((doc) => toPlaceCard(doc, config)),
      viewer,
    ),
    meta,
  };
}

export const places = {
  ...content,
  list(query, config, viewer) {
    if (query.type === 'service') return listProviders(query, config, viewer);
    const { page, type, q, locality, category, amenity, minPrice, maxPrice, sort = 'newest' } = query;
    const words = wordFilter(q, WORD_FIELDS.place);
    const filter = { status: REVIEW.APPROVED, ...words };
    if (type) filter.type = type;
    if (locality) filter.locality = locality;
    if (category) filter.category = category;
    if (amenity) filter.amenities = amenity;
    const price = {
      ...(sort.startsWith('price') && { $gt: 0 }), // a place with no price has no position in this order
      ...(minPrice !== undefined && { $gte: minPrice }),
      ...(maxPrice !== undefined && { $lte: maxPrice }),
    };
    if (Object.keys(price).length) filter.priceFrom = price;
    return content.cards(
      Place.find(filter)
        .select(NOT_ON_PLACE_CARDS)
        .sort(SORTS[sort] ?? NEWEST),
      page,
      config,
    );
  },

  /** The kinds approved places of a type really have, most common first: [{ name, count }]. */
  async categories({ type }) {
    const found = await Place.aggregate([
      { $match: { status: REVIEW.APPROVED, type } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: MOST_CATEGORIES },
    ]);
    return found.map(({ _id, count }) => ({ name: _id, count }));
  },
};
