import { REVIEW } from '../../db/fields.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { endOfDayInTenali } from '../../utils/tenaliTime.js';
import { reviewedContent } from '../review/review.service.js';
import { Event } from './event.model.js';
import { NOT_ON_EVENT_CARDS, toEvent, toEventCard } from './event.view.js';

const SOONEST = { startsAt: 1, _id: 1 };
/** How many days after today each choice reaches. */
const DAYS_AHEAD = { today: 0, week: 6, month: 29 };

const content = reviewedContent({
  Model: Event,
  noun: 'event',
  toCard: toEventCard,
  toView: toEvent,
  optional: ['description', 'organizer', 'category', 'price', 'registrationUrl', 'phone'],
});

export const events = {
  ...content,
  /** What is on or still to come; an event that has started stays until it ends. */
  list({ page, q, locality, when, price, category }, config) {
    const now = new Date();
    const words = wordFilter(q, WORD_FIELDS.event);
    const filter = { status: REVIEW.APPROVED, endsAt: { $gt: now }, ...words };
    if (locality) filter.locality = locality;
    if (when) filter.startsAt = { $lte: endOfDayInTenali(now, DAYS_AHEAD[when]) };
    if (category) filter.category = category;
    if (price === 'free') filter.price = 0;
    return content.cards(Event.find(filter).select(NOT_ON_EVENT_CARDS).sort(SOONEST), page, config);
  },
};
