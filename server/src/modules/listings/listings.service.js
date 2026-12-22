import { AppError } from '../../utils/AppError.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { assertMayRemove, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { forgetContent } from '../content/forget.js';
import { isSavedBy } from '../favourites/favourite.model.js';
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

function toFilter({ owner, q, minPrice, maxPrice, ...query }) {
  const filter = { status: 'active', ...wordFilter(q, WORD_FIELDS.listing) };
  for (const field of ['type', 'locality', 'condition', 'kind'])
    if (query[field]) filter[field] = query[field];
  if (owner) filter.ownerId = owner;
  if (minPrice !== undefined) filter.price = { $gte: minPrice };
  if (maxPrice !== undefined) filter.price = { ...filter.price, $lte: maxPrice };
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

export async function getListing(id, viewer, config) {
  const listing = await Listing.findById(id).select('+phone').populate(OWNER).lean();
  if (!listing?.ownerId) throw gone();
  const isMine = isOwner(viewer, listing.ownerId._id);
  if (listing.status !== 'active' && !isMine && !canContent(viewer, 'view', 'listing', listing)) throw gone();
  const isSaved = await isSavedBy(viewer, id);
  return toListing(listing, config, { isMine, isSaved });
}

/** `reviewListings` is a platform setting: when it is on, listings wait for approval like places do. */
export async function createListing(input, owner, config, { reviewListings }) {
  const status = reviewListings ? 'pending' : 'active';
  const listing = await Listing.create({ ...input, status, ownerId: owner._id });
  return getListing(listing._id, owner, config);
}

async function findMine(id, user) {
  const listing = await Listing.findById(id).select('+phone');
  if (!listing) throw gone();
  if (!isOwner(user, listing.ownerId)) throw AppError.forbidden();
  return listing;
}

/** Replaces every editable field, so clearing an optional one really clears it. */
export async function updateListing(id, input, user, config, { reviewListings }) {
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
  // Sent back earlier, or checked before it goes live: the new words are checked too. Hidden stays hidden.
  if (listing.status !== 'hidden' && (reviewListings || ['pending', 'rejected'].includes(listing.status))) {
    listing.set({ status: 'pending', reviewNote: undefined });
  }
  await listing.save();
  await deletePhotos(config, dropped);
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
  await deletePhotos(config, listing.photoIds);
  if (!isOwner(user, listing.ownerId)) {
    const target = { targetKind: 'listing', targetId: listing._id, targetName: listing.title };
    await recordAudit(user, { action: 'content.delete', ...target, targetUserId: listing.ownerId });
  }
}

export async function getContact(id) {
  const listing = await Listing.findOne({ _id: id, status: 'active' }).select('+phone').lean();
  if (!listing) throw gone();
  return { phone: listing.phone };
}
