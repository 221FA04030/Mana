import { AppError } from '../../utils/AppError.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { assertMayRemove, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { forgetContent } from '../content/forget.js';
import { dropPhotos } from '../content/photos.js';
import { isSavedBy } from '../favourites/favourite.model.js';
import { assertMayUsePhotos } from '../uploads/ownPhotos.js';
import { assertNotBlockedBy, withoutBlocked } from '../users/blocks.service.js';
import { AUTHOR_FIELDS } from '../users/user.view.js';
import { Listing } from './listing.model.js';
import { NOT_ON_LISTING_CARDS, toListing, toListingCard } from './listing.view.js';
import { rentalTypesOn } from './rentals.service.js';
import { isRental, PRICE_FOR } from './rentals.js';

const OWNER = { path: 'ownerId', select: `${AUTHOR_FIELDS} locality createdAt` };
const SELLER = { path: 'ownerId', select: AUTHOR_FIELDS };
/** Filters that simply equal the field of the same name. */
const SAME = 'type locality condition category furnishing fuel gearbox kind brand'.split(' ');
const NEWEST = { createdAt: -1, _id: -1 };
const SORTS = {
  newest: () => NEWEST,
  price_low: (price) => ({ [price]: 1, _id: -1 }),
  price_high: (price) => ({ [price]: -1, _id: -1 }),
};
const gone = () => AppError.notFound('This listing is no longer here.');

function toFilter({ types, owner, q, group, minPrice, maxPrice, duration, ...query }) {
  const { minSeats, minBedrooms, available } = query;
  const filter = { status: 'active', ...wordFilter(q, WORD_FIELDS.listing) };
  for (const field of SAME) if (query[field]) filter[field] = query[field];
  if (query.suits) filter.suits = { $in: [query.suits, 'anyone'] };
  if (owner) filter.ownerId = owner;
  if (group && !query.type) filter.type = { $in: types };
  if (available) filter.available = true;
  if (minSeats) filter.seats = { $gte: minSeats };
  if (minBedrooms) filter.bedrooms = { $gte: minBedrooms };
  const price = {
    ...(duration !== 'day' && { $gt: 0 }), // only rentals that have such a price
    ...(minPrice !== undefined && { $gte: minPrice }),
    ...(maxPrice !== undefined && { $lte: maxPrice }),
  };
  if (Object.keys(price).length) filter[PRICE_FOR[duration]] = price;
  return filter;
}

const cards = ({ docs, meta }, config) => ({ data: docs.map((doc) => toListingCard(doc, config)), meta });

/** Rentals come with how many match in all. */
export async function listListings(query, viewer, config, settings) {
  const types = rentalTypesOn(settings);
  // Some fields belong to one type each, not the shared schema; validation has made them safe.
  const blocked = await withoutBlocked(viewer, 'ownerId');
  const filter = { ...toFilter({ ...query, types }), ...blocked };
  if (query.owner) filter.ownerId = { $eq: query.owner, ...blocked.ownerId };
  const found = Listing.find(filter, null, { strictQuery: false }).sort(
    SORTS[query.sort](PRICE_FOR[query.duration]),
  );
  const [page, total] = await Promise.all([
    getPage(found.select(NOT_ON_LISTING_CARDS).populate(SELLER), query.page),
    query.group || isRental(query.type) ? Listing.countDocuments(filter, { strictQuery: false }) : undefined,
  ]);
  const { data, meta } = cards(page, config);
  return { data, meta: total === undefined ? meta : { ...meta, total } };
}

/** `group` keeps only what they sell, or only what they rent out: bikes, cars and homes. */
export async function listMine(user, { page, group }, config) {
  const type = { sale: 'product', rental: { $ne: 'product' } }[group];
  const found = Listing.find({ ownerId: user._id, ...(type && { type }) }).sort(NEWEST);
  const { docs, meta } = await getPage(found, page);
  return { data: docs.map((d) => ({ ...toListingCard(d, config), description: d.description ?? '' })), meta };
}

export async function getListing(id, viewer, config) {
  const listing = await Listing.findById(id).select('+phone').populate(OWNER).lean();
  if (!listing?.ownerId) throw gone();
  const isMine = isOwner(viewer, listing.ownerId._id);
  if (listing.status !== 'active' && !isMine && !canContent(viewer, 'view', 'listing', listing)) throw gone();
  const isSaved = await isSavedBy(viewer, id);
  return toListing(listing, config, { isMine, isSaved });
}

/** Rentals always wait for approval. With the platform setting `reviewListings`, every listing does. */
export async function createListing(input, owner, config, { reviewListings }) {
  const status = reviewListings || isRental(input.type) ? 'pending' : 'active';
  const listing = await Listing.create({ ...input, status, ownerId: owner._id });
  return getListing(listing._id, owner, config);
}

async function findMine(id, user) {
  const listing = await Listing.findById(id).select('+phone');
  if (!listing) throw gone();
  if (!isOwner(user, listing.ownerId)) throw AppError.forbidden();
  return listing;
}

/**
 * An owner's edit sends a rental back to be checked, so an approved page cannot turn into something nobody
 * saw. Saying whether it is free today is not such an edit. Other listings are checked again when they were sent
 * back, or while the platform setting says so; one that a moderator hid stays hidden.
 */
function sendToReview(listing, { reviewListings }) {
  if (!isRental(listing.type)) {
    if (listing.status === 'hidden') return;
    if (!reviewListings && !['pending', 'rejected'].includes(listing.status)) return;
  }
  const isLive = ['active', 'closed'].includes(listing.status);
  if (isLive && listing.directModifiedPaths().every((path) => path === 'available')) return;
  listing.set({ status: 'pending', reviewNote: undefined });
}

/** Replaces every editable field, so clearing an optional one really clears it. */
export async function updateListing(id, input, user, config, settings) {
  const listing = await findMine(id, user);
  if (input.type !== listing.type) throw AppError.invalid('A listing cannot change its type.');
  assertMayUsePhotos(input.photoIds, { kept: listing.photoIds, purpose: 'listing', user });
  const dropped = listing.photoIds.filter((photo) => !input.photoIds.includes(photo));
  const { type, ...fields } = input;
  const cleared = {
    description: undefined,
    address: undefined,
    ...(type === 'house' && { bedrooms: undefined, furnishing: undefined }),
    ...(type === 'product' && { category: undefined }),
    ...(type === 'car' && { fuel: undefined, gearbox: undefined }),
    ...(isRental(type) && {
      pricePerHour: undefined,
      terms: undefined,
      brand: undefined,
      kind: undefined,
      pricePerWeek: undefined,
      pricePerMonth: undefined,
    }),
  };
  listing.set({ ...cleared, ...fields });
  sendToReview(listing, settings);
  await listing.save();
  await dropPhotos(config, dropped);
  return getListing(id, user, config);
}

export async function setStatus(id, status, user, config) {
  const listing = await findMine(id, user);
  if (listing.status === 'hidden') throw AppError.forbidden('This listing was hidden by a moderator.');
  if (!['active', 'closed'].includes(listing.status))
    throw AppError.forbidden('This listing is not live yet.');
  listing.status = status;
  await listing.save();
  return getListing(id, user, config);
}

export async function deleteListing(id, user, config) {
  const listing = await Listing.findById(id).lean();
  if (!listing) throw gone();
  assertMayRemove(user, listing.ownerId, 'listing', listing);
  await Listing.deleteOne({ _id: id });
  await forgetContent(id);
  await dropPhotos(config, listing.photoIds);
  if (!isOwner(user, listing.ownerId)) {
    const target = { targetKind: 'listing', targetId: listing._id, targetName: listing.title };
    await recordAudit(user, { action: 'content.delete', ...target, targetUserId: listing.ownerId });
  }
}

export async function getContact(id, viewer) {
  const listing = await Listing.findOne({ _id: id, status: 'active' }).select('+phone').lean();
  if (!listing) throw gone();
  await assertNotBlockedBy(listing.ownerId, viewer);
  return { phone: listing.phone };
}
