import { REVIEW } from '../../db/fields.js';
import { Event } from '../events/event.model.js';
import { Listing } from '../listings/listing.model.js';
import { Place } from '../places/place.model.js';
import { Post } from '../posts/post.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import * as view from './home.view.js';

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
export async function getHome({ locality }, config, now = new Date()) {
  const listings = (type, limit) => nearFirst(Listing, { status: 'active', type }, limit, locality);
  const places = (type, limit) => nearFirst(Place, { status: REVIEW.APPROVED, type }, limit, locality);
  const promotions = (placement, limit) =>
    Promotion.find({ status: REVIEW.APPROVED, placement, startsAt: { $lte: now }, endsAt: { $gt: now } })
      .sort({ endsAt: 1 })
      .limit(limit)
      .lean();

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
    promotions('banner', 8),
    nearFirst(Post, { status: 'published' }, 10, locality),
    listings('product', 10),
    listings('bike', 5),
    listings('car', 5),
    listings('house', 4),
    places('street-food', 5),
    places('restaurant', 5),
    places('hotel', 5),
    Event.find({ status: REVIEW.APPROVED, endsAt: { $gt: now } })
      .sort({ startsAt: 1 })
      .limit(5)
      .lean(),
    places('service', 4),
    places('business', 4),
    promotions('offer', 4),
  ]);
  await Post.populate(posts, { path: 'authorId', select: 'name avatarId' });

  const show = (toView, ...lists) => lists.flat().map((doc) => toView(doc, config));
  const everything = [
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
  ];
  return {
    isSample: everything.flat().some((doc) => doc.isSample),
    data: {
      banners: show(view.banner, banners),
      community: show(
        view.post,
        posts.filter((post) => post.authorId),
      ), // skips deleted authors
      marketplace: show(view.product, products),
      rides: show(view.ride, bikes, cars),
      homes: show(view.house, houses),
      food: show(view.food, streetFood, restaurants),
      stays: show(view.stay, hotels),
      events: show(view.event, events),
      services: show(view.service, services),
      businesses: show(view.business, businesses),
      offers: show(view.offer, offers),
    },
  };
}
