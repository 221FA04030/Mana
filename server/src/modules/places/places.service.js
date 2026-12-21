import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { assertMayRemove, isAdmin, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { wordFilter } from '../../utils/search.js';
import { deletePhotos } from '../uploads/cloudinary.js';
import { Place } from './place.model.js';
import { toPlace, toPlaceCard } from './place.view.js';

const NEWEST = { createdAt: -1, _id: -1 };
const LONGEST_WAITING = { updatedAt: 1, _id: 1 };
const SEARCHED = ['name', 'category', 'knownFor', 'description'];
/** What an edit clears when the form leaves it empty. */
const OPTIONAL = ['description', 'address', 'hours', 'phone', 'knownFor', 'priceFrom', 'priceTo'];
const gone = () => AppError.notFound('This place is no longer here.');

async function cards(query, page, config) {
  const { docs, meta } = await getPage(query, page);
  return { data: docs.map((doc) => toPlaceCard(doc, config)), meta };
}

export function listPlaces({ page, type, q, locality }, config) {
  const filter = { status: REVIEW.APPROVED, ...wordFilter(q, SEARCHED) };
  if (type) filter.type = type;
  if (locality) filter.locality = locality;
  return cards(Place.find(filter).sort(NEWEST), page, config);
}

export const listMine = (user, { page }, config) =>
  cards(Place.find({ ownerId: user._id }).sort(NEWEST), page, config);

export const listWaiting = ({ page }, config) =>
  cards(Place.find({ status: REVIEW.PENDING }).sort(LONGEST_WAITING), page, config);

export async function getPlace(id, viewer, config) {
  const place = await Place.findById(id).lean();
  const access = { isMine: isOwner(viewer, place?.ownerId), isAdmin: isAdmin(viewer) };
  if (!place || (place.status !== REVIEW.APPROVED && !access.isMine && !access.isAdmin)) throw gone();
  return toPlace(place, config, access);
}

export async function createPlace(input, owner, config) {
  const place = await Place.create({ ...input, ownerId: owner._id });
  return getPlace(place._id, owner, config);
}

/** Every edit goes back to review: an approved page must not turn into something nobody checked. */
export async function updatePlace(id, { type, ...fields }, user, config) {
  const place = await Place.findById(id);
  if (!place) throw gone();
  if (!isOwner(user, place.ownerId)) throw AppError.forbidden();
  if (type !== place.type) throw AppError.invalid('A place cannot change its type.');
  const dropped = place.photoIds.filter((photo) => !fields.photoIds.includes(photo));
  const cleared = Object.fromEntries(OPTIONAL.map((name) => [name, undefined]));
  place.set({ ...cleared, ...fields, status: REVIEW.PENDING, reviewNote: undefined });
  await place.save();
  await deletePhotos(config, dropped);
  return getPlace(id, user, config);
}

export async function reviewPlace(id, { decision, note, version }, admin, config) {
  const change = note
    ? { $set: { status: decision, reviewNote: note } }
    : { $set: { status: decision }, $unset: { reviewNote: 1 } };
  const place = await Place.findOneAndUpdate({ _id: id, updatedAt: new Date(version) }, change).lean();
  if (!place) {
    if (!(await Place.exists({ _id: id }))) throw gone();
    throw AppError.conflict('This place changed while you were reading it. Reload and check it again.');
  }
  return getPlace(id, admin, config);
}

export async function deletePlace(id, user, config) {
  const place = await Place.findById(id).lean();
  if (!place) throw gone();
  assertMayRemove(user, place.ownerId);
  await Place.deleteOne({ _id: id });
  await deletePhotos(config, place.photoIds);
}
