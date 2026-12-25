import { AppError } from '../../utils/AppError.js';
import { check } from '../../middleware/validate.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { can } from '../access/access.js';
import { contentPermission, MODULES, moduleOf } from '../access/permissions.js';
import { DayCount } from '../analytics/analytics.model.js';
import { recordAudit } from '../audit/audit.js';
import { currentOnly, isOver, KINDS } from '../content/kinds.js';
import { dropPhotos } from '../content/photos.js';
import { Event } from '../events/event.model.js';
import { eventBody } from '../events/event.schema.js';
import { events } from '../events/events.service.js';
import { jobBody } from '../jobs/job.schema.js';
import { JOB_OPTIONAL, jobs } from '../jobs/jobs.service.js';
import { listingBody } from '../listings/listing.schema.js';
import { isRental } from '../listings/rentals.js';
import { deleteListing } from '../listings/listings.service.js';
import { decide } from '../moderation/decide.js';
import { hide, restore } from '../moderation/moderation.service.js';
import { notifyPublished } from '../notifications/publish.js';
import { Place } from '../places/place.model.js';
import { placeBody } from '../places/place.schema.js';
import { places } from '../places/places.service.js';
import { postBody } from '../posts/post.schema.js';
import { deletePost } from '../posts/posts.service.js';
import { Promotion } from '../promotions/promotion.model.js';
import { promotionBody } from '../promotions/promotion.schema.js';
import { preparePromotion, PROMOTION_OPTIONAL, promotions } from '../promotions/promotions.service.js';
import { Report, UNSETTLED } from '../reports/report.model.js';
import { getHistory } from '../reports/cases.service.js';
import { stallBody } from '../streetfood/streetFood.schema.js';
import { STALL_OPTIONAL, streetFood } from '../streetfood/streetFood.service.js';
import { largePhotos, ownsPhoto, photoUrl } from '../uploads/cloudinary.js';
import { User } from '../users/user.model.js';
import { toPage } from '../../utils/pages.js';
import { getTablePage } from './adminPages.js';

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

/** The members' own forms check what staff enter too, and the members' own services delete. */
const RULES = {
  post: { body: postBody, optional: ['locality', 'topic'], remove: deletePost },
  listing: {
    body: listingBody,
    optional:
      'description address bedrooms brand kind pricePerHour pricePerWeek pricePerMonth terms category furnishing fuel gearbox'.split(
        ' ',
      ),
    remove: deleteListing,
  },
  place: {
    body: placeBody,
    optional: [
      'description',
      'address',
      'hours',
      'phone',
      'knownFor',
      'priceFrom',
      'priceTo',
      'menu',
      'amenities',
      'experienceYears',
    ],
    remove: places.remove,
  },
  event: {
    body: eventBody,
    optional: ['description', 'organizer', 'category', 'price', 'registrationUrl', 'phone'],
    remove: events.remove,
  },
  promotion: { body: promotionBody, optional: PROMOTION_OPTIONAL, remove: promotions.remove },
  job: { body: jobBody, optional: JOB_OPTIONAL, remove: jobs.remove },
  stall: { body: stallBody, optional: STALL_OPTIONAL, remove: streetFood.remove },
};
/** Fields a form may fill in, for the page that shows and edits one item. */
const EDITABLE = {
  post: ['text', 'locality', 'topic'],
  listing:
    'title description price locality address phone condition category available brand kind pricePerHour pricePerWeek pricePerMonth terms seats ac fuel gearbox driver bedrooms furnishing suits'.split(
      ' ',
    ),
  place:
    'name category knownFor description locality address hours phone priceFrom priceTo menu amenities experienceYears'.split(
      ' ',
    ),
  event:
    'name description startsAt endsAt venue locality organizer category price registrationUrl phone'.split(
      ' ',
    ),
  promotion: ['placement', 'title', 'subtitle', 'startsAt', 'endsAt', ...PROMOTION_OPTIONAL],
  job: [
    'title',
    'company',
    'category',
    'description',
    'experience',
    'employmentType',
    'locality',
    'applyBy',
    ...JOB_OPTIONAL,
  ],
  stall: ['name', 'category', 'locality', 'address', ...STALL_OPTIONAL],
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
    isEnded: isOver(kind, doc),
    locality: doc.locality ?? null,
    category: doc.category ?? null,
    price: doc.price ?? doc.priceFrom ?? null,
    closedAs: doc.closedAs ?? null,
    available: doc.available ?? null,
    startsAt: doc.startsAt ?? null,
    endsAt: doc.endsAt ?? null,
    likeCount: doc.likeCount ?? null,
    commentCount: doc.commentCount ?? null,
    ...(hasDates(kind) && {
      placement: doc.placement ?? null,
      isFeatured: doc.isFeatured ?? false,
      carouselPriority: doc.carouselPriority ?? 0,
      carouselFrom: doc.carouselFrom ?? null,
      carouselUntil: doc.carouselUntil ?? null,
    }),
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

/** What to look for in one module, or in several of the same kind together. */
async function filterFor(modules, { q, status, locality, owner }) {
  const chosen = [modules].flat();
  const { kind } = MODULES[chosen[0]];
  const types = chosen.flatMap((name) => MODULES[name].type ?? []);
  const { owner: ownerField, live } = KINDS[kind];
  const filter = { ...(types.length && { type: { $in: types } }), ...wordFilter(q, WORD_FIELDS[kind]) };
  if (locality) filter.locality = locality;
  if (owner) filter[ownerField] = owner;
  if (status === 'live') {
    filter.status = live;
    if (hasDates(kind)) filter.endsAt = { $gt: new Date() };
    if (kind === 'job') Object.assign(filter, currentOnly(kind, new Date()));
  } else if (status === 'approved') {
    filter.status = kind === 'listing' ? { $in: [live, 'closed'] } : live;
  } else if (status === 'ended') {
    if (hasDates(kind)) filter.endsAt = { $lte: new Date() };
    else if (kind === 'job') filter.$or = [{ closedAs: { $ne: null } }, { deadline: { $lte: new Date() } }];
    else filter.status = 'closed';
  } else if (status === 'reported') {
    filter._id = { $in: await Report.distinct('targetId', { kind, status: { $in: UNSETTLED } }) };
  } else if (status) filter.status = status;
  return filter;
}

/** Table rows for things of any module: [{ doc, module }]. */
async function toRows(found, config) {
  const docs = found.map(({ doc }) => doc);
  const ownerOf = ({ doc, module }) => doc[KINDS[MODULES[module].kind].owner];
  const [personOf, reports] = await Promise.all([
    namesOf(found.map(ownerOf)),
    Report.aggregate([
      { $match: { targetId: { $in: docs.map(({ _id }) => _id) }, status: { $in: UNSETTLED } } },
      { $group: { _id: '$targetId', count: { $sum: 1 } } },
    ]),
  ]);
  const reportsOf = new Map(reports.map(({ _id, count }) => [String(_id), count]));
  return found.map((one) => ({
    ...toRow(one.doc, one.module, config),
    owner: personOf(ownerOf(one)),
    reportCount: reportsOf.get(String(one.doc._id)) ?? 0,
  }));
}

/** One module's list, or that of several modules of the same kind together. */
export async function listContent(modules, { page, sort, ...query }, config) {
  const { kind } = MODULES[[modules].flat()[0]];
  const { docs, meta } = await getTablePage(KINDS[kind].Model, await filterFor(modules, query), {
    page,
    sort: SORTS[sort],
  });
  const found = docs.map((doc) => ({ doc, module: moduleOf(kind, doc.type) }));
  return { data: await toRows(found, config), meta };
}

/** The tabs of Events & Promotions: which modules each looks in, and what it leaves. */
const PROMOTION_TABS = {
  all: {},
  events: { modules: ['events'] },
  offers: { modules: ['offers'], only: { placement: 'offer' } },
  ads: { modules: ['offers'], only: { placement: 'banner' } },
  pending: { status: 'pending' },
  featured: { only: { isFeatured: true } },
  expired: { status: 'ended' },
};
export const PROMOTION_TAB_NAMES = Object.keys(PROMOTION_TABS);
/** Events and offers are stored apart; both count as one list here. */
const PROMOTION_MODELS = { events: Event, offers: Promotion };

/** Events, offers and advertisements in one list, as far as this administrator may see them. */
export async function listPromotions({ tab, page, sort, ...query }, viewer, config) {
  const { modules = ['events', 'offers'], status, only } = PROMOTION_TABS[tab];
  const seen = modules.filter((module) => can(viewer, contentPermission(module, 'view')));
  if (!seen.length) return { data: [], meta: { page: 1, hasMore: false, total: 0 } };

  const filters = await Promise.all(
    seen.map(async (module) => ({
      ...(await filterFor(module, { ...query, status: status ?? query.status })),
      ...only,
    })),
  );
  const pick = (module, i) => [
    { $match: PROMOTION_MODELS[module].find().cast(PROMOTION_MODELS[module], filters[i]) },
    { $project: { module: { $literal: module }, createdAt: 1, updatedAt: 1, carouselPriority: 1 } },
  ];
  const [first, second] = seen;
  const { skip, limit, slice } = toPage(page);
  const [ids, totals] = await Promise.all([
    PROMOTION_MODELS[first].aggregate([
      ...pick(first, 0),
      ...(second
        ? [{ $unionWith: { coll: PROMOTION_MODELS[second].collection.name, pipeline: pick(second, 1) } }]
        : []),
      { $sort: { ...(tab === 'featured' && { carouselPriority: -1 }), ...SORTS[sort] } },
      { $skip: skip },
      { $limit: limit },
    ]),
    Promise.all(seen.map((module, i) => PROMOTION_MODELS[module].countDocuments(filters[i]))),
  ]);
  const { docs: order, meta } = slice(ids);
  const stored = await Promise.all(
    seen.map((module) => PROMOTION_MODELS[module].find({ _id: { $in: order.map(({ _id }) => _id) } }).lean()),
  );
  const byId = new Map(stored.flat().map((doc) => [String(doc._id), doc]));
  const found = order.flatMap(({ _id, module }) => {
    const doc = byId.get(String(_id));
    return doc ? [{ doc, module }] : [];
  });
  return { data: await toRows(found, config), meta: { ...meta, total: totals.reduce((a, b) => a + b, 0) } };
}

/**
 * Whether Home's hero puts it first, how high, and on which days. It changes nothing people wrote, so what is
 * live stays live, and what waits for approval still waits.
 */
export async function setCarousel(module, id, settings, admin) {
  const { doc, kind } = await find(module, id);
  if (!hasDates(kind)) throw AppError.invalid('Only events, offers and advertisements can be featured.');
  const { isFeatured: before } = doc;
  doc.set(settings);
  const changed = doc.modifiedPaths();
  if (!changed.length) return;
  await doc.save({ timestamps: false });
  const step = before === doc.isFeatured ? 'carousel' : doc.isFeatured ? 'feature' : 'unfeature';
  await recordAudit(admin, {
    ...audited(kind, doc),
    action: `content.${step}`,
    detail: { changed, isFeatured: doc.isFeatured, priority: doc.carouselPriority },
  });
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
  const isChecked = kind !== 'post' && (kind !== 'listing' || isRental(doc.type));
  const isApproved = [KINDS[kind].live, 'closed'].includes(doc.status);
  if (isChecked && isApproved && !can(admin, contentPermission(module, 'approve'))) {
    doc.status = 'pending';
  }
  await doc.save();
  await notifyPublished(kind, id); // the time or place of a live event may have changed
  await dropPhotos(config, dropped);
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

  if (kind === 'job' && ['close', 'reopen'].includes(step))
    return jobs.setState(id, step === 'close' ? 'closed' : 'open', admin);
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
