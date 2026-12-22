import { REVIEW } from '../../db/fields.js';
import { moduleOf } from '../access/permissions.js';
import { Event } from '../events/event.model.js';
import { toEventCard } from '../events/event.view.js';
import { Listing } from '../listings/listing.model.js';
import { toListingCard } from '../listings/listing.view.js';
import { Place } from '../places/place.model.js';
import { toPlaceCard } from '../places/place.view.js';
import { Post } from '../posts/post.model.js';
import { toPostCard } from '../posts/post.view.js';
import { likedIds } from '../posts/posts.service.js';
import { runningPromotions } from '../promotions/promotions.service.js';

const NEWEST = { createdAt: -1 };

/** The newest matches from one locality first, then from everywhere else until the limit. */
async function nearFirst(Model, filter, limit, locality) {
  if (!locality) return Model.find(filter).sort(NEWEST).limit(limit).lean();
  const near = await Model.find({ ...filter, locality })
    .sort(NEWEST)
    .limit(limit)
    .lean();
  if (near.length === limit) return near;
  const rest = await Model.find({ ...filter, locality: { $ne: locality } })
    .sort(NEWEST)
    .limit(limit - near.length)
    .lean();
  return [...near, ...rest];
}

/** Everything Home shows, in one answer. Only published, approved and current content. */
export async function getHome({ locality }, viewer, config, { isShown = () => true, now = new Date() } = {}) {
  /** Nothing of a feature that is switched off. */
  const ifShown = (module, find) => (isShown(module) ? find() : []);
  const listings = (type, limit) =>
    ifShown(moduleOf('listing', type), () => nearFirst(Listing, { status: 'active', type }, limit, locality));
  const places = (type, limit) =>
    ifShown(moduleOf('place', type), () =>
      nearFirst(Place, { status: REVIEW.APPROVED, type }, limit, locality),
    );

  const [
    banners,
    posts,
    products,
    bikes,
    cars,
    houses,
    streetFood,
    restaurants,
    hotels,
    events,
    services,
    businesses,
    offers,
  ] = await Promise.all([
    ifShown('offers', () => runningPromotions('banner', 8, config, now)),
    ifShown('community', () => nearFirst(Post, { status: 'published' }, 10, locality)),
    listings('product', 10),
    listings('bike', 5),
    listings('car', 5),
    listings('house', 4),
    places('street-food', 5),
    places('restaurant', 5),
    places('hotel', 5),
    ifShown('events', () =>
      Event.find({ status: REVIEW.APPROVED, endsAt: { $gt: now } })
        .sort({ startsAt: 1 })
        .limit(5)
        .lean(),
    ),
    places('service', 4),
    places('business', 4),
    ifShown('offers', () => runningPromotions('offer', 4, config, now)),
  ]);
  const [liked] = await Promise.all([
    likedIds(posts, viewer),
    Post.populate(posts, { path: 'authorId', select: 'name avatarId' }),
  ]);

  const show = (toView, ...lists) => lists.flat().map((doc) => toView(doc, config));
  return {
    banners,
    community: posts
      .filter((post) => post.authorId) // skips deleted authors
      .map((post) => ({ ...toPostCard(post, config), likedByMe: liked.has(String(post._id)) })),
    marketplace: show(toListingCard, products),
    rides: show(toListingCard, bikes, cars),
    homes: show(toListingCard, houses),
    food: show(toPlaceCard, streetFood, restaurants),
    stays: show(toPlaceCard, hotels),
    events: show(toEventCard, events),
    services: show(toPlaceCard, services),
    businesses: show(toPlaceCard, businesses),
    offers,
  };
}
