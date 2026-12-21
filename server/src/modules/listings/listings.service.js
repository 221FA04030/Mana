import { AppError } from '../../utils/AppError.js';
import { assertMayRemove, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { Favourite } from '../favourites/favourite.model.js';
import { deletePhotos } from '../uploads/cloudinary.js';
import { Listing } from './listing.model.js';
import { toListing, toListingCard } from './listing.view.js';

const OWNER = { path: 'ownerId', select: 'name avatarId locality createdAt' };
const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  price_low: { price: 1, _id: -1 },
  price_high: { price: -1, _id: -1 },
};
const gone = () => AppError.notFound('This listing is no longer here.');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every word must appear in the title or the description. */
const wordFilters = (q = '') =>
  q
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => new RegExp(escapeRegex(word), 'i'))
    .map((pattern) => ({ $or: [{ title: pattern }, { description: pattern }] }));

function toFilter({ owner, q, minPrice, maxPrice, ...query }) {
  const filter = { status: 'active' };
  for (const field of ['type', 'locality', 'condition', 'kind'])
    if (query[field]) filter[field] = query[field];
  if (owner) filter.ownerId = owner;
  if (minPrice !== undefined) filter.price = { $gte: minPrice };
  if (maxPrice !== undefined) filter.price = { ...filter.price, $lte: maxPrice };
  const words = wordFilters(q);
  if (words.length) filter.$and = words;
  return filter;
}

const cards = ({ docs, meta }, config) => ({ data: docs.map((doc) => toListingCard(doc, config)), meta });

export async function listListings(query, config) {
  // `condition` and `kind` belong to one type each, not the shared schema; validation has made them safe.
  const found = Listing.find(toFilter(query), null, { strictQuery: false }).sort(SORTS[query.sort]);
  return cards(await getPage(found, query.page), config);
}

export async function listMine(user, { page }, config) {
  return cards(await getPage(Listing.find({ ownerId: user._id }).sort(SORTS.newest), page), config);
}

export async function listSaved(user, { page }, config) {
  const found = Favourite.find({ userId: user._id })
    .sort(SORTS.newest)
    .populate({ path: 'listingId', match: { status: 'active' } });
  const { docs, meta } = await getPage(found, page);
  return cards({ docs: docs.map((saved) => saved.listingId).filter(Boolean), meta }, config);
}

export async function getListing(id, viewer, config) {
  const listing = await Listing.findById(id).select('+phone').populate(OWNER).lean();
  if (!listing?.ownerId) throw gone();
  const isMine = isOwner(viewer, listing.ownerId._id);
  if (listing.status !== 'active' && !isMine) throw gone();
  const isSaved = Boolean(viewer && (await Favourite.exists({ userId: viewer._id, listingId: id })));
  return toListing(listing, config, { isMine, isSaved });
}

export async function createListing(input, owner, config) {
  const listing = await Listing.create({ ...input, ownerId: owner._id });
  return getListing(listing._id, owner, config);
}

async function findMine(id, user) {
  const listing = await Listing.findById(id).select('+phone');
  if (!listing) throw gone();
  if (!isOwner(user, listing.ownerId)) throw AppError.forbidden();
  return listing;
}

/** Replaces every editable field, so clearing an optional one really clears it. */
export async function updateListing(id, input, user, config) {
  const listing = await findMine(id, user);
  if (input.type !== listing.type) throw AppError.invalid('A listing cannot change its type.');
  const dropped = listing.photoIds.filter((photo) => !input.photoIds.includes(photo));
  const { type, ...fields } = input;
  const cleared = {
    description: undefined,
    address: undefined,
    ...(type === 'house' && { bedrooms: undefined }),
  };
  listing.set({ ...cleared, ...fields });
  await listing.save();
  await deletePhotos(config, dropped);
  return getListing(id, user, config);
}

export async function setStatus(id, status, user, config) {
  const listing = await findMine(id, user);
  if (listing.status === 'hidden') throw AppError.forbidden('This listing was hidden by a moderator.');
  listing.status = status;
  await listing.save();
  return getListing(id, user, config);
}

export async function deleteListing(id, user, config) {
  const listing = await Listing.findById(id).lean();
  if (!listing) throw gone();
  assertMayRemove(user, listing.ownerId);
  await Listing.deleteOne({ _id: id });
  await Favourite.deleteMany({ listingId: id });
  await deletePhotos(config, listing.photoIds);
}

export async function getContact(id) {
  const listing = await Listing.findOne({ _id: id, status: 'active' }).select('+phone').lean();
  if (!listing) throw gone();
  return { phone: listing.phone };
}

export async function setSaved(listingId, user, saved) {
  const key = { userId: user._id, listingId };
  if (!saved) {
    await Favourite.deleteOne(key);
  } else {
    if (!(await Listing.exists({ _id: listingId, status: 'active' }))) throw gone();
    await Favourite.updateOne(key, {}, { upsert: true });
  }
  return { isSaved: saved };
}
