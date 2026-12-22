import { AppError } from '../../utils/AppError.js';
import { check } from '../../middleware/validate.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { can } from '../access/access.js';
import { contentPermission, MODULES, moduleOf } from '../access/permissions.js';
import { DayCount } from '../analytics/analytics.model.js';
import { recordAudit } from '../audit/audit.js';
import { KINDS } from '../content/kinds.js';
import { eventBody } from '../events/event.schema.js';
import { events } from '../events/events.service.js';
import { listingBody } from '../listings/listing.schema.js';
import { isRental } from '../listings/rentals.js';
import { deleteListing } from '../listings/listings.service.js';
import { decide } from '../moderation/decide.js';
import { hide, restore } from '../moderation/moderation.service.js';
import { Place } from '../places/place.model.js';
import { placeBody } from '../places/place.schema.js';
import { places } from '../places/places.service.js';
import { postBody } from '../posts/post.schema.js';
import { deletePost } from '../posts/posts.service.js';
import { promotionBody } from '../promotions/promotion.schema.js';
import { preparePromotion, promotions } from '../promotions/promotions.service.js';
import { Report, UNSETTLED } from '../reports/report.model.js';
import { getHistory } from '../reports/cases.service.js';
import { deletePhotos, largePhotos, ownsPhoto, photoUrl } from '../uploads/cloudinary.js';
import { User } from '../users/user.model.js';
import { getTablePage } from './adminPages.js';

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

/** The members' own forms check what staff enter too, and the members' own services delete. */
const RULES = {
  post: { body: postBody, optional: ['locality'], remove: deletePost },
  listing: {
    body: listingBody,
    optional: ['description', 'address', 'bedrooms', 'brand', 'kind', 'pricePerWeek', 'pricePerMonth'],
    remove: deleteListing,
  },
  place: {
    body: placeBody,
    optional: ['description', 'address', 'hours', 'phone', 'knownFor', 'priceFrom', 'priceTo'],
    remove: places.remove,
  },
  event: {
    body: eventBody,
    optional: ['description', 'price', 'registrationUrl', 'phone'],
    remove: events.remove,
  },
  promotion: { body: promotionBody, optional: ['code', 'tone'], remove: promotions.remove },
};
/** Fields a form may fill in, for the page that shows and edits one item. */
const EDITABLE = {
  post: ['text', 'locality'],
  listing:
    'title description price locality address phone condition available brand kind pricePerWeek pricePerMonth seats ac driver bedrooms suits'.split(
      ' ',
    ),
  place: 'name category knownFor description locality address hours phone priceFrom priceTo'.split(' '),
  event: 'name description startsAt endsAt venue locality price registrationUrl phone'.split(' '),
  promotion: 'placement title subtitle code tone targetType targetId startsAt endsAt'.split(' '),
};
const gone = () => AppError.notFound('This is no longer here.');
const hasDates = (kind) => ['event', 'promotion'].includes(kind);

const toRow = (doc, module, config) => {
  const { kind } = MODULES[module];
  return {
    id: String(doc._id),
    kind,
    module,
    name: KINDS[kind].name(doc),
    imageUrl: photoUrl(config, doc.photoIds[0], { width: 240, height: 240 }),
    status: doc.status,
    isEnded: hasDates(kind) ? doc.endsAt <= new Date() : false,
    locality: doc.locality ?? null,
    category: doc.category ?? null,
    price: doc.price ?? doc.priceFrom ?? null,
    available: doc.available ?? null,
    startsAt: doc.startsAt ?? null,
    endsAt: doc.endsAt ?? null,
    likeCount: doc.likeCount ?? null,
    commentCount: doc.commentCount ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
};

async function namesOf(ids) {
  const people = await User.find({ _id: { $in: ids } })
    .select('name')
    .lean();
  const byId = new Map(people.map(({ _id, name }) => [String(_id), name]));
  return (id) => ({ id: String(id), name: byId.get(String(id)) ?? 'Deleted account' });
}

/** One module's list, or that of several modules of the same kind together. */
export async function listContent(modules, { page, q, status, locality, owner, sort }, config) {
  const chosen = [modules].flat();
  const { kind } = MODULES[chosen[0]];
  const types = chosen.flatMap((name) => MODULES[name].type ?? []);
  const { Model, owner: ownerField, live } = KINDS[kind];
  const filter = { ...(types.length && { type: { $in: types } }), ...wordFilter(q, WORD_FIELDS[kind]) };
  if (locality) filter.locality = locality;
  if (owner) filter[ownerField] = owner;
  if (status === 'live') {
    filter.status = live;
    if (hasDates(kind)) filter.endsAt = { $gt: new Date() };
  } else if (status === 'approved') {
    filter.status = kind === 'listing' ? { $in: [live, 'closed'] } : live;
  } else if (status === 'ended') {
    if (hasDates(kind)) filter.endsAt = { $lte: new Date() };
    else filter.status = 'closed';
  } else if (status === 'reported') {
    filter._id = { $in: await Report.distinct('targetId', { kind, status: { $in: UNSETTLED } }) };
  } else if (status) filter.status = status;

  const { docs, meta } = await getTablePage(Model, filter, { page, sort: SORTS[sort] });
  const [personOf, reports] = await Promise.all([
    namesOf(docs.map((doc) => doc[ownerField])),
    Report.aggregate([
      { $match: { targetId: { $in: docs.map(({ _id }) => _id) }, status: { $in: UNSETTLED } } },
      { $group: { _id: '$targetId', count: { $sum: 1 } } },
    ]),
  ]);
  const reportsOf = new Map(reports.map(({ _id, count }) => [String(_id), count]));
  const data = docs.map((doc) => ({
    ...toRow(doc, moduleOf(kind, doc.type), config),
    owner: personOf(doc[ownerField]),
    reportCount: reportsOf.get(String(doc._id)) ?? 0,
  }));
  return { data, meta };
}

async function find(module, id) {
  const { kind, type } = MODULES[module];
  const { Model } = KINDS[kind];
  const doc = await Model.findOne({ _id: id, ...(type && { type }) }).select(
    kind === 'listing' ? '+phone' : '',
  );
  if (!doc) throw gone();
  return { doc, kind };
}

/** For notes: 404 for something that is not there, or belongs to another module. */
export const assertExists = async (module, id) => void (await find(module, id));

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Places with the same phone number or the same name: the usual sign of a copy. */
async function possibleCopies(doc) {
  const same = [{ name: new RegExp(`^${escapeRegex(doc.name)}$`, 'i') }];
  if (doc.phone) same.push({ phone: doc.phone });
  const found = await Place.find({ _id: { $ne: doc._id }, $or: same })
    .limit(5)
    .select('name type status')
    .lean();
  return found.map((d) => ({ id: String(d._id), name: d.name, type: d.type, status: d.status }));
}

export async function getContent(module, id, viewer, config) {
  const { doc, kind } = await find(module, id);
  const plain = doc.toObject();
  const ownerId = plain[KINDS[kind].owner];
  const [personOf, views, reportCount, history, copies] = await Promise.all([
    namesOf([ownerId]),
    DayCount.aggregate([
      { $match: { type: 'view', key: `${kind}:${id}` } },
      { $group: { _id: null, count: { $sum: '$count' } } },
    ]),
    Report.countDocuments({ targetId: id, status: { $in: UNSETTLED } }),
    getHistory(id),
    kind === 'place' ? possibleCopies(plain) : [],
  ]);
  const may = (action) => can(viewer, contentPermission(module, action));
  return {
    ...toRow(plain, module, config),
    owner: personOf(ownerId),
    fields: Object.fromEntries(EDITABLE[kind].map((name) => [name, plain[name] ?? null])),
    type: plain.type ?? null,
    photos: largePhotos(config, plain.photoIds),
    version: plain.updatedAt,
    reviewNote: plain.reviewNote ?? null,
    viewCount: views[0]?.count ?? 0,
    reportCount,
    copies,
    ...history,
    may: { update: may('update'), delete: may('delete'), approve: may('approve') },
  };
}

/** Checks what was entered with the members' own rules, and that the photos belong here. */
async function prepared(module, input, { admin, owner, kept = [] }) {
  const { kind, type } = MODULES[module];
  const fields = check(RULES[kind].body, { ...input, ...(type && { type }) });
  const isAllowed = (photo) =>
    kept.includes(photo) || [admin, owner].some((person) => ownsPhoto(photo, kind, person._id));
  if (!fields.photoIds.every(isAllowed)) throw AppError.invalid('Choose photos you uploaded.');
  return kind === 'promotion' ? preparePromotion(fields, owner) : fields;
}

const audited = (kind, doc) => ({
  targetKind: kind,
  targetId: doc._id,
  targetName: KINDS[kind].name(doc),
  targetUserId: doc[KINDS[kind].owner],
});

/** Adds something for a member (or for the administrator). It waits for approval exactly as theirs would. */
export async function createContent(module, { ownerId, item }, admin, settings) {
  const { kind } = MODULES[module];
  const owner = ownerId ? await User.findById(ownerId) : admin;
  if (!owner)
    throw AppError.invalid('Choose an existing member.', [
      { field: 'ownerId', message: 'Choose an existing member' },
    ]);
  const fields = await prepared(module, item, { admin, owner });
  const status =
    kind === 'listing' && (settings.reviewListings || isRental(MODULES[module].type))
      ? { status: 'pending' }
      : {};
  const doc = await KINDS[kind].Model.create({ ...fields, ...status, [KINDS[kind].owner]: owner._id });
  await recordAudit(admin, { ...audited(kind, doc), action: 'content.create' });
  return { id: String(doc._id) };
}

export async function updateContent(module, id, { version, item }, admin, config) {
  const { doc, kind } = await find(module, id);
  if (doc.updatedAt.toISOString() !== version) {
    throw AppError.conflict('This changed while you were editing it. Reload and try again.');
  }
  const owner = (await User.findById(doc[KINDS[kind].owner])) ?? admin;
  const fields = await prepared(module, item, { admin, owner, kept: [...doc.photoIds] });
  const dropped = doc.photoIds.filter((photo) => !fields.photoIds.includes(photo));
  const changes = { ...fields };
  delete changes.type; // fixed by the module
  doc.set({ ...Object.fromEntries(RULES[kind].optional.map((name) => [name, undefined])), ...changes });
  const changed = doc.modifiedPaths({ includeChildren: false });
  // Someone who may not approve cannot put unchecked words on a page that was approved.
  const isChecked = ['place', 'event', 'promotion'].includes(kind) || isRental(doc.type);
  const isApproved = [KINDS[kind].live, 'closed'].includes(doc.status);
  if (isChecked && isApproved && !can(admin, contentPermission(module, 'approve'))) {
    doc.status = 'pending';
  }
  await doc.save();
  await deletePhotos(config, dropped);
  await recordAudit(admin, { ...audited(kind, doc), action: 'content.update', detail: { changed } });
}

/** Which statuses each step starts from, where it is not a decision about approval. */
const LISTING_STEPS = { close: ['active', 'closed'], reopen: ['closed', 'active'] };

export async function changeStatus(module, id, { step, note, version }, admin) {
  const { doc, kind } = await find(module, id);
  if (step === 'approve') return decide(kind, id, { decision: 'approved', note, version }, admin);
  if (step === 'reject') return decide(kind, id, { decision: 'rejected', note, version }, admin);
  if (step === 'hide') return hide(kind, id, note, admin);
  if (step === 'restore') return restore(kind, id, admin);

  if (kind !== 'listing') throw AppError.invalid('Only a listing can be marked sold or rented.');
  if (step === 'close' || step === 'reopen') {
    const [from, to] = LISTING_STEPS[step];
    if (doc.status !== from) throw AppError.conflict('This listing has already changed. Reload the page.');
    doc.status = to;
  } else {
    if (doc.available === undefined) throw AppError.invalid('This listing has no availability.');
    doc.available = step === 'available';
  }
  await doc.save();
  return recordAudit(admin, { ...audited(kind, doc), action: `content.${step}` });
}

export async function deleteContent(module, id, admin, config) {
  const { kind } = await find(module, id);
  await RULES[kind].remove(id, admin, config); // writes the audit entry, unless it is the admin's own
}
