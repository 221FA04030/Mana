import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { getPage } from '../../utils/pages.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { Event } from '../events/event.model.js';
import { Place } from '../places/place.model.js';
import { reviewedContent } from '../review/review.service.js';
import { StreetFoodListing } from '../streetfood/streetFood.model.js';
import { Promotion } from './promotion.model.js';
import { toPromotion, toPromotionCard } from './promotion.view.js';

const ENDING_SOONEST = { endsAt: 1, _id: 1 };
const TARGETS = { place: Place, event: Event, stall: StreetFoodListing };
const MODULE_OF = { event: 'events', stall: 'streetfood' };
const MODULE_OF_PLACE = {
  restaurant: 'restaurants',
  hotel: 'hotels',
  service: 'services',
  business: 'businesses',
};

const findTarget = (type, filter) => TARGETS[type].findOne({ ...filter, status: REVIEW.APPROVED }).lean();

/** Leaves out promotions whose place or event is gone or hidden: they would open nothing. */
export async function withLiveTarget(promotions) {
  const live = new Set();
  await Promise.all(
    Object.entries(TARGETS).map(async ([type, Model]) => {
      const ids = promotions.filter((p) => p.targetType === type).map((p) => p.targetId);
      if (!ids.length) return;
      const found = await Model.find({ _id: { $in: ids }, status: REVIEW.APPROVED })
        .select('_id')
        .lean();
      for (const { _id } of found) live.add(String(_id));
    }),
  );
  return promotions.filter((p) => !p.targetId || live.has(String(p.targetId)));
}

const running = (placement, now, q) =>
  Promotion.find({
    status: REVIEW.APPROVED,
    placement,
    startsAt: { $lte: now },
    endsAt: { $gt: now },
    ...wordFilter(q, WORD_FIELDS.promotion),
  }).sort(ENDING_SOONEST);

/** What Home shows now. */
export async function runningPromotions(placement, limit, config, now = new Date()) {
  const found = await withLiveTarget(await running(placement, now).limit(limit).lean());
  return found.map((doc) => toPromotionCard(doc, config));
}

/** Fills in what people may not choose, and checks that what it is for, if anything, is their own. */
export async function preparePromotion(input, user) {
  if (!input.targetId) {
    return { ...input, module: input.placement === 'offer' ? 'offers' : 'ads', sponsored: true };
  }
  const target = await findTarget(input.targetType, { _id: input.targetId, ownerId: user._id });
  if (!target) {
    const message = 'Choose one of your own approved places or events';
    throw AppError.invalid(message, [{ field: 'targetId', message }]);
  }
  const module = MODULE_OF[input.targetType] ?? MODULE_OF_PLACE[target.type];
  return { ...input, module, sponsored: true };
}

/** What an edit clears when the form leaves it empty. */
export const PROMOTION_OPTIONAL = (
  'code tone targetType targetId description businessName locality address phone originalPrice offerPrice ' +
  'discountPercent link ctaText'
).split(' ');

const content = reviewedContent({
  Model: Promotion,
  noun: 'promotion',
  toCard: toPromotionCard,
  toView: async (doc, config, { isMine, isAdmin }) => {
    const target = doc.targetId && (await findTarget(doc.targetType, { _id: doc.targetId }));
    const isShown = (target || !doc.targetId) && doc.startsAt <= new Date();
    if (!isShown && !isMine && !isAdmin) throw AppError.notFound('This promotion is no longer here.');
    return toPromotion(doc, config, target);
  },
  optional: PROMOTION_OPTIONAL,
  prepare: preparePromotion,
});

export const promotions = {
  ...content,
  async list({ page, placement, q }, config) {
    const { docs, meta } = await getPage(running(placement, new Date(), q), page);
    return { data: (await withLiveTarget(docs)).map((doc) => toPromotionCard(doc, config)), meta };
  },
};
