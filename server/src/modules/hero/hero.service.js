import { REVIEW } from '../../db/fields.js';
import { currentOnly } from '../content/kinds.js';
import { Event } from '../events/event.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { withLiveTarget } from '../promotions/promotions.service.js';
import { sightSlides } from '../sights/sights.service.js';
import { photoUrl } from '../uploads/cloudinary.js';

export const MOST_SLIDES = 10;
/** More than are shown, because a promotion whose place or event is gone is left out afterwards. */
const CANDIDATES = 40;
const PHOTO = { width: 1200, height: 632 };

const TYPES = ['ad', 'offer', 'event'];
/**
 * Promotions (advertisements), then offers, then events. Within each kind: featured first, then the admins'
 * priority, then the newest. Nobody can pay to be higher.
 */
const inOrder = (a, b) =>
  TYPES.indexOf(a.slide.type) - TYPES.indexOf(b.slide.type) ||
  b.doc.isFeatured - a.doc.isFeatured ||
  b.doc.carouselPriority - a.doc.carouselPriority ||
  b.doc.createdAt - a.doc.createdAt;

const find = (Model, kind, now) =>
  Model.aggregate([
    {
      $match: {
        status: REVIEW.APPROVED,
        'photoIds.0': { $exists: true },
        ...currentOnly(kind, now),
        $and: [
          { $or: [{ carouselFrom: null }, { carouselFrom: { $lte: now } }] },
          { $or: [{ carouselUntil: null }, { carouselUntil: { $gt: now } }] },
        ],
      },
    },
    {
      $set: {
        isFeatured: { $ifNull: ['$isFeatured', false] },
        carouselPriority: { $ifNull: ['$carouselPriority', 0] },
      },
    },
    // By placement first, so that many offers never leave the advertisements ("banner") out.
    { $sort: { placement: 1, isFeatured: -1, carouselPriority: -1, createdAt: -1, _id: -1 } },
    { $limit: CANDIDATES },
  ]);

const eventSlide = (d) => ({
  type: 'event',
  title: d.name,
  text: d.venue,
  startsAt: d.startsAt,
  cta: 'See event',
});
const promotionSlide = (d) =>
  d.placement === 'offer'
    ? { type: 'offer', title: d.title, text: d.subtitle, cta: 'View offer' }
    : { type: 'ad', title: d.title, text: d.subtitle, cta: d.ctaText ?? 'Learn more' };

/**
 * What the top of Home shows now: what is approved, running and has a photo, or, when there is no such thing, the
 * admins' photographs of Tenali. Empty when there are none of those either. Worked out on every request, so
 * something that starts, ends or is deleted counts at once.
 */
export async function getHero(config, { events = true, promotions = true } = {}, now = new Date()) {
  if (!config.cloudinary) return []; // no photo can be shown
  const [eventDocs, promotionDocs] = await Promise.all([
    events ? find(Event, 'event', now) : [],
    promotions ? find(Promotion, 'promotion', now).then(withLiveTarget) : [],
  ]);
  const slides = [
    ...eventDocs.map((doc) => ({ doc, slide: eventSlide(doc) })),
    ...promotionDocs.map((doc) => ({ doc, slide: promotionSlide(doc) })),
  ];
  if (!slides.length) return sightSlides(config, MOST_SLIDES);
  return slides
    .sort(inOrder)
    .slice(0, MOST_SLIDES)
    .map(({ doc, slide }) => ({
      id: String(doc._id),
      ...slide,
      imageUrl: photoUrl(config, doc.photoIds[0], PHOTO),
    }));
}
