import { REVIEW } from '../../db/fields.js';
import { moduleOf } from '../access/permissions.js';
import { Event } from '../events/event.model.js';
import { NOT_ON_EVENT_CARDS, toEventCard } from '../events/event.view.js';
import { Listing } from '../listings/listing.model.js';
import { NOT_ON_LISTING_CARDS, toListingCard } from '../listings/listing.view.js';
import { Place } from '../places/place.model.js';
import { NOT_ON_PLACE_CARDS, toPlaceCard } from '../places/place.view.js';
import { Post } from '../posts/post.model.js';
import { toPostCard } from '../posts/post.view.js';
import { likedIds } from '../posts/posts.service.js';
import { runningPromotions } from '../promotions/promotions.service.js';
import { withLikes } from '../providers/engagement.service.js';
import { withoutBlocked } from '../users/blocks.service.js';
import { AUTHOR_FIELDS } from '../users/user.view.js';
import { StreetFoodListing } from '../streetfood/streetFood.model.js';
import { NOT_ON_STALL_CARDS, toStallCard } from '../streetfood/streetFood.view.js';

const NEWEST = { createdAt: -1 };

/** The newest matches from one locality first, then from everywhere else until the limit. */
async function nearFirst(Model, filter, limit, locality, fields = '') {
  const newest = (where) =>
    Model.find({ ...filter, ...where })
      .select(fields)
      .sort(NEWEST)
      .limit(limit)
      .lean();
  if (!locality) return newest();
  // Asked for together: waiting to see how many are near would be a second trip to the database.
  const [near, rest] = await Promise.all([newest({ locality }), newest({ locality: { $ne: locality } })]);
  return [...near, ...rest].slice(0, limit);
}

/** Everything Home shows, in one answer. Only published, approved and current content. */
export async function getHome({ locality }, viewer, config, { isShown = () => true, now = new Date() } = {}) {
  /** Nothing of a feature that is switched off. */
  const ifShown = (module, find) => (isShown(module) ? find() : []);
  const [notTheirPosts, notTheirListings] = await Promise.all([
    withoutBlocked(viewer, 'authorId'),
    withoutBlocked(viewer, 'ownerId'),
  ]);
  const listings = (type, limit) =>
    ifShown(moduleOf('listing', type), () =>
      nearFirst(
        Listing,
        { status: 'active', type, ...notTheirListings },
        limit,
        locality,
        NOT_ON_LISTING_CARDS,
      ),
    );
  const places = (type, limit) =>
    ifShown(moduleOf('place', type), () =>
      nearFirst(Place, { status: REVIEW.APPROVED, type }, limit, locality, NOT_ON_PLACE_CARDS),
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
    ifShown('community', () => nearFirst(Post, { status: 'published', ...notTheirPosts }, 10, locality)),
    listings('product', 10),
    listings('bike', 5),
    listings('car', 5),
    listings('house', 4),
    ifShown('streetfood', () =>
      nearFirst(StreetFoodListing, { status: REVIEW.APPROVED }, 5, locality, NOT_ON_STALL_CARDS),
    ),
    places('restaurant', 5),
    places('hotel', 5),
    ifShown('events', () =>
      Event.find({ status: REVIEW.APPROVED, endsAt: { $gt: now } })
        .select(NOT_ON_EVENT_CARDS)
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
    Post.populate(posts, { path: 'authorId', select: AUTHOR_FIELDS }),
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
    food: [...show(toStallCard, streetFood), ...show(toPlaceCard, restaurants)],
    stays: show(toPlaceCard, hotels),
    events: show(toEventCard, events),
    services: await withLikes(show(toPlaceCard, services), viewer),
    businesses: show(toPlaceCard, businesses),
    offers,
  };
}
