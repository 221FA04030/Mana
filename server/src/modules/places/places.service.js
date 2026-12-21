import { REVIEW } from '../../db/fields.js';
import { wordFilter } from '../../utils/search.js';
import { reviewedContent } from '../review/review.service.js';
import { Place } from './place.model.js';
import { toPlace, toPlaceCard } from './place.view.js';

const NEWEST = { createdAt: -1, _id: -1 };

const content = reviewedContent({
  Model: Place,
  noun: 'place',
  toCard: toPlaceCard,
  toView: toPlace,
  optional: ['description', 'address', 'hours', 'phone', 'knownFor', 'priceFrom', 'priceTo'],
});

export const places = {
  ...content,
  list({ page, type, q, locality }, config) {
    const words = wordFilter(q, ['name', 'category', 'knownFor', 'description']);
    const filter = { status: REVIEW.APPROVED, ...words };
    if (type) filter.type = type;
    if (locality) filter.locality = locality;
    return content.cards(Place.find(filter).sort(NEWEST), page, config);
  },
};
