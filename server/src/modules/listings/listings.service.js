import { AppError } from '../../utils/AppError.js';
import { assertMayRemove, isAdmin, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { forgetContent } from '../content/forget.js';
import { isSavedBy } from '../favourites/favourite.model.js';
import { deletePhotos, ownsPhoto } from '../uploads/cloudinary.js';
import { Listing } from './listing.model.js';
import { toListing, toListingCard } from './listing.view.js';
import { isRental, PRICE_FOR, RENTAL_TYPES } from './rentals.js';

const OWNER = { path: 'ownerId', select: 'name avatarId locality createdAt' };
const NEWEST = { createdAt: -1, _id: -1 };
const SORTS = {
  newest: () => NEWEST,
  price_low: (price) => ({ [price]: 1, _id: -1 }),
  price_high: (price) => ({ [price]: -1, _id: -1 }),
};
const gone = () => AppError.notFound('This listing is no longer here.');

function toFilter({ owner, q, group, minPrice, maxPrice, minSeats, available, duration, ...query }) {
  const filter = { status: 'active', ...wordFilter(q, WORD_FIELDS.listing) };
  for (const field of ['type', 'locality', 'condition', 'kind', 'brand'])
    if (query[field]) filter[field] = query[field];
  if (owner) filter.ownerId = owner;
  if (group && !query.type) filter.type = { $in: RENTAL_TYPES };
  if (available) filter.available = true;
  if (minSeats) filter.seats = { $gte: minSeats };
  const price = {
    ...(duration !== 'day' && { $gt: 0 }), // only rentals that have such a price
    ...(minPrice !== undefined && { $gte: minPrice }),
    ...(maxPrice !== undefined && { $lte: maxPrice }),
  };
  if (Object.keys(price).length) filter[PRICE_FOR[duration]] = price;
  return filter;
}

const cards = ({ docs, meta }, config) => ({ data: docs.map((doc) => toListingCard(doc, config)), meta });

export async function listListings(query, config) {
  // Some fields belong to one type each, not the shared schema; validation has made them safe.
  const found = Listing.find(toFilter(query), null, { strictQuery: false }).sort(
    SORTS[query.sort](PRICE_FOR[query.duration]),
  );
  return cards(await getPage(found, query.page), config);
}

export async function listMine(user, { page }, config) {
  return cards(await getPage(Listing.find({ ownerId: user._id }).sort(NEWEST), page), config);
}

export async function getListing(id, viewer, config) {
  const listing = await Listing.findById(id).select('+phone').populate(OWNER).lean();
  if (!listing?.ownerId) throw gone();
  const isMine = isOwner(viewer, listing.ownerId._id);
  if (listing.status !== 'active' && !isMine && !isAdmin(viewer)) throw gone();
  const isSaved = await isSavedBy(viewer, id);
  return toListing(listing, config, { isMine, isSaved, isAdmin: isAdmin(viewer) });
}

export async function createListing(input, owner, config) {
  const listing = await Listing.create({
    ...input,
    ownerId: owner._id,
    ...(isRental(input.type) && { status: 'pending' }),
  });
  return getListing(listing._id, owner, config);
}

async function findMine(id, user) {
  const listing = await Listing.findById(id).select('+phone');
  if (!listing) throw gone();
  if (!isOwner(user, listing.ownerId)) throw AppError.forbidden();
  return listing;
}

/** Its owner; for a rental, an admin too. */
async function findEditable(id, user) {
  const listing = await Listing.findById(id).select('+phone');
  if (!listing) throw gone();
  if (!isOwner(user, listing.ownerId) && !(isAdmin(user) && isRental(listing.type)))
    throw AppError.forbidden();
  return listing;
}

/**
 * An owner's edit sends a rental back to be checked, so an approved page cannot turn into something nobody
 * saw. Saying whether it is free today is not such an edit, and an admin's own edit needs no second look.
 */
function sendToReview(listing, user) {
  if (!isRental(listing.type) || !isOwner(user, listing.ownerId)) return;
  const isLive = ['active', 'closed'].includes(listing.status);
  if (isLive && listing.directModifiedPaths().every((path) => path === 'available')) return;
  listing.set({ status: 'pending', reviewNote: undefined });
}

/** Replaces every editable field, so clearing an optional one really clears it. */
export async function updateListing(id, input, user, config) {
  const listing = await findEditable(id, user);
  if (input.type !== listing.type) throw AppError.invalid('A listing cannot change its type.');
  const mayUse = (photo) => listing.photoIds.includes(photo) || ownsPhoto(photo, 'listing', user._id);
  if (!input.photoIds.every(mayUse)) throw AppError.invalid('Choose photos you uploaded.');
  const dropped = listing.photoIds.filter((photo) => !input.photoIds.includes(photo));
  const { type, ...fields } = input;
  const cleared = {
    description: undefined,
    address: undefined,
    ...(type === 'house' && { bedrooms: undefined }),
    ...(isRental(type) && {
      brand: undefined,
      kind: undefined,
      pricePerWeek: undefined,
      pricePerMonth: undefined,
    }),
  };
  listing.set({ ...cleared, ...fields });
  sendToReview(listing, user);
  await listing.save();
  await deletePhotos(config, dropped);
  return getListing(id, user, config);
}

export async function setStatus(id, status, user, config) {
  const listing = await findMine(id, user);
  if (listing.status === 'hidden') throw AppError.forbidden('This listing was hidden by a moderator.');
  if (!['active', 'closed'].includes(listing.status))
    throw AppError.forbidden('An admin has to approve this listing first.');
  listing.status = status;
  await listing.save();
  return getListing(id, user, config);
}

export async function deleteListing(id, user, config) {
  const listing = await Listing.findById(id).lean();
  if (!listing) throw gone();
  assertMayRemove(user, listing.ownerId);
  await Listing.deleteOne({ _id: id });
  await forgetContent(id);
  await deletePhotos(config, listing.photoIds);
}

export async function getContact(id) {
  const listing = await Listing.findOne({ _id: id, status: 'active' }).select('+phone').lean();
  if (!listing) throw gone();
  return { phone: listing.phone };
}
