import { REVIEW } from '../../db/fields.js';
import { dayEnds, dayInTenali, dayStarts } from '../../utils/tenaliTime.js';
import { can } from '../access/access.js';
import { contentPermission, MODULE_NAMES, MODULES } from '../access/permissions.js';
import { ActiveDay, DayCount } from '../analytics/analytics.model.js';
import { ONLINE_MS } from '../analytics/track.js';
import { AuditLog } from '../audit/audit.model.js';
import { KINDS } from '../content/kinds.js';
import { Listing } from '../listings/listing.model.js';
import { Place } from '../places/place.model.js';
import { Comment } from '../posts/comment.model.js';
import { Post } from '../posts/post.model.js';
import { Report, UNSETTLED } from '../reports/report.model.js';
import { User } from '../users/user.model.js';

const DAY = 24 * 60 * 60 * 1000;
const TIME_ZONE = 'Asia/Kolkata';
const REVIEWED = ['place', 'stall', 'job', 'event', 'promotion', 'listing'];

/** Numbers for the period and the one before, counted by the database. `type` splits a collection. */
async function growth(Model, { start, end, before }, field) {
  const within = (from, to) => ({
    $sum: { $cond: [{ $and: [{ $gte: ['$createdAt', from] }, { $lt: ['$createdAt', to] }] }, 1, 0] },
  });
  const rows = await Model.aggregate([
    {
      $group: {
        _id: field ? `$${field}` : null,
        total: { $sum: 1 },
        added: within(start, new Date(end.getTime() + 1)),
        previous: within(before, start),
      },
    },
  ]);
  return new Map(rows.map(({ _id, ...row }) => [_id ?? 'all', row]));
}

/** Different people who used the site from one day to another. */
async function activePeople(first, last) {
  const [row] = await ActiveDay.aggregate([
    { $match: { day: { $gte: first, $lte: last } } },
    { $group: { _id: '$userId' } },
    { $count: 'people' },
  ]);
  return row?.people ?? 0;
}

/** The first day counting has anything for. Earlier days are unknown, not zero. */
export async function trackedSince() {
  const [active, counted] = await Promise.all(
    [ActiveDay, DayCount].map((Model) => Model.findOne().sort({ day: 1 }).select('day').lean()),
  );
  return [active?.day, counted?.day].filter(Boolean).sort()[0] ?? null;
}

const createdBetween = (from, to) => User.countDocuments({ createdAt: { $gte: from, $lte: to } });

/** The overview's cards. Each person gets only those their role may see. */
export async function getOverview(viewer, period, now = new Date()) {
  const seesAll = can(viewer, 'analytics.view');
  const maySee = (permission) => seesAll || can(viewer, permission);
  const day = (daysAgo) => dayInTenali(new Date(now - daysAgo * DAY));
  const today = day(0);
  const month = `${today.slice(0, 7)}-01`;
  const lastOfPreviousMonth = dayInTenali(new Date(dayStarts(month) - DAY / 2));
  const since = await trackedSince();
  /** Compared only when the whole earlier stretch was counted. */
  const ifTracked = (first, find) => (since && since <= first ? find() : null);
  const cards = [];
  const add = (key, permission, find) => {
    if (maySee(permission)) cards.push(find().then((card) => ({ key, previous: null, ...card })));
  };

  const perKind = {};
  const grown = (kind) => {
    perKind[kind] ??= growth(KINDS[kind].Model, period, ['listing', 'place'].includes(kind) ? 'type' : null);
    return perKind[kind];
  };
  const none = { total: 0, added: 0, previous: 0 };

  add('users', 'users.view', async () => {
    const { total, added, previous } = (await growth(User, period)).get('all') ?? none;
    return { value: total, added, previous };
  });
  add('activeToday', 'users.view', async () => ({
    value: await activePeople(today, today),
    previous: await ifTracked(day(1), () => activePeople(day(1), day(1))),
    online: await User.countDocuments({ lastActiveAt: { $gte: new Date(now - ONLINE_MS) } }),
  }));
  add('dau', 'users.view', async () => {
    const average = async (first, last) => {
      const from = first < since ? since : first;
      const counted = Math.round((dayEnds(last) - dayStarts(from)) / DAY);
      const total = await ActiveDay.countDocuments({ day: { $gte: from, $lte: last } });
      return Math.round((total / counted) * 10) / 10;
    };
    if (!since || since > period.last) return { value: 0 };
    return {
      value: await average(period.first, period.last),
      previous: await ifTracked(period.firstBefore, () => average(period.firstBefore, period.lastBefore)),
    };
  });
  add('wau', 'users.view', async () => ({
    value: await activePeople(day(6), today),
    previous: await ifTracked(day(13), () => activePeople(day(13), day(7))),
  }));
  add('mau', 'users.view', async () => ({
    value: await activePeople(day(29), today),
    previous: await ifTracked(day(59), () => activePeople(day(59), day(30))),
  }));
  add('newToday', 'users.view', async () => ({
    value: await createdBetween(dayStarts(today), now),
    previous: await createdBetween(dayStarts(day(1)), dayEnds(day(1))),
  }));
  add('newMonth', 'users.view', async () => ({
    value: await createdBetween(dayStarts(month), now),
    previous: await createdBetween(
      dayStarts(`${lastOfPreviousMonth.slice(0, 7)}-01`),
      dayEnds(lastOfPreviousMonth),
    ),
  }));
  for (const module of MODULE_NAMES) {
    const { kind, type } = MODULES[module];
    add(module, `${module}.view`, async () => {
      const { total, added, previous } = (await grown(kind)).get(type ?? 'all') ?? none;
      return { value: total, added, previous };
    });
  }
  const approvable = MODULE_NAMES.filter((name) => can(viewer, contentPermission(name, 'approve')));
  if (seesAll || approvable.length) {
    add('pending', seesAll ? 'analytics.view' : `${approvable[0]}.view`, async () => {
      const pending = await countByStatus(seesAll ? MODULE_NAMES : approvable);
      return { value: pending.pending };
    });
  }
  add('reported', 'reports.view', async () => ({
    value: (await Report.distinct('targetId', { status: { $in: UNSETTLED } })).length,
  }));
  add('suspended', 'users.view', async () => ({
    value: await User.countDocuments({ status: 'suspended' }),
  }));
  return { cards: await Promise.all(cards), trackedSince: since };
}

/** Pending, approved and rejected content in some modules, and how long decisions took. */
export async function countByStatus(modules) {
  const counts = { pending: 0, approved: 0, rejected: 0 };
  let timed = 0;
  let ms = 0;
  await Promise.all(
    REVIEWED.map(async (kind) => {
      const mine = modules.filter((name) => MODULES[name].kind === kind);
      if (!mine.length) return;
      const types = mine.map((name) => MODULES[name].type).filter(Boolean);
      const { Model, live } = KINDS[kind];
      const rows = await Model.aggregate([
        {
          $match: {
            status: { $in: [REVIEW.PENDING, live, REVIEW.REJECTED] },
            ...(types.length && { type: { $in: types } }),
          },
        },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            decided: { $sum: { $cond: [{ $gt: ['$reviewedAt', null] }, 1, 0] } },
            timed: { $sum: { $cond: [{ $isNumber: '$reviewMs' }, 1, 0] } },
            ms: { $sum: '$reviewMs' },
          },
        },
      ]);
      for (const row of rows) {
        timed += row.timed;
        ms += row.ms;
        // Most listings go live unchecked: only those somebody approved count as approved.
        if (row._id === live) counts.approved += kind === 'listing' ? row.decided : row.count;
        else counts[row._id] += row.count;
      }
    }),
  );
  return { ...counts, averageMs: timed ? Math.round(ms / timed) : null, timed };
}

/** How many records were made on each day of the period. */
async function perDay(Model, { start, end, labels }, match = {}, field = 'createdAt') {
  const rows = await Model.aggregate([
    { $match: { ...match, [field]: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { date: `$${field}`, format: '%Y-%m-%d', timezone: TIME_ZONE } },
        count: { $sum: 1 },
      },
    },
  ]);
  const byDay = new Map(rows.map(({ _id, count }) => [_id, count]));
  return labels.map((label) => byDay.get(label) ?? 0);
}

/** Days before counting began are null: nobody knows, and a chart must not draw them as zero. */
const known = (labels, since, valueOf) =>
  labels.map((label) => (since && label >= since ? (valueOf(label) ?? 0) : null));

export async function getSeries(period, now = new Date()) {
  const { labels, first, last } = period;
  const since = await trackedSince();
  const inPeriod = { day: { $gte: first, $lte: last } };
  const [active, counted, months, ...made] = await Promise.all([
    ActiveDay.aggregate([{ $match: inPeriod }, { $group: { _id: '$day', count: { $sum: 1 } } }]),
    DayCount.aggregate([
      { $match: { ...inPeriod, type: { $in: ['login', 'search', 'view', 'feature'] } } },
      { $group: { _id: { day: '$day', type: '$type' }, count: { $sum: '$count' } } },
    ]),
    ActiveDay.aggregate([
      { $match: { day: { $gte: dayInTenali(new Date(now - 365 * DAY)) } } },
      { $group: { _id: { month: { $substrBytes: ['$day', 0, 7] }, userId: '$userId' } } },
      { $group: { _id: '$_id.month', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    perDay(User, period),
    perDay(Post, period),
    perDay(Comment, period),
    perDay(Listing, period),
    perDay(Place, period),
    perDay(KINDS.event.Model, period),
    perDay(KINDS.promotion.Model, period),
    perDay(KINDS.stall.Model, period),
    perDay(KINDS.job.Model, period),
    perDay(Report, period),
    perDay(AuditLog, period, { action: /^(content|comment|report)\./ }, 'at'),
  ]);
  const activeBy = new Map(active.map(({ _id, count }) => [_id, count]));
  const countBy = new Map(counted.map(({ _id, count }) => [`${_id.type} ${_id.day}`, count]));
  const tracked = (type) => known(labels, since, (label) => countBy.get(`${type} ${label}`));
  const [
    registrations,
    posts,
    comments,
    listings,
    places,
    events,
    offers,
    stalls,
    jobs,
    reports,
    moderation,
  ] = made;
  return {
    labels,
    trackedSince: since,
    series: {
      registrations,
      active: known(labels, since, (label) => activeBy.get(label)),
      logins: tracked('login'),
      searches: tracked('search'),
      views: tracked('view'),
      posts,
      comments,
      listings,
      places: places.map((count, i) => count + stalls[i]),
      jobs,
      events,
      offers,
      reports,
      moderation,
    },
    months: months.map(({ _id, count }) => ({ label: _id, count })),
  };
}

const TOP = 10;

/** Which features are opened, what is added where, what is looked at most and who adds most. */
export async function getRankings(viewer, { start, end, first, last }) {
  const inPeriod = { day: { $gte: first, $lte: last } };
  const made = { createdAt: { $gte: start, $lte: end } };
  const mostViewed = (kind) =>
    DayCount.aggregate([
      { $match: { ...inPeriod, type: 'view', key: { $regex: `^${kind}:` } } },
      { $group: { _id: '$key', count: { $sum: '$count' } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: TOP * 3 }, // some may have been deleted since
      { $set: { id: { $toObjectId: { $last: { $split: ['$_id', ':'] } } } } },
      {
        $lookup: {
          from: KINDS[kind].Model.collection.name,
          localField: 'id',
          foreignField: '_id',
          as: 'doc',
        },
      },
      { $unwind: '$doc' },
      { $limit: TOP },
      {
        $project: {
          _id: 0,
          id: 1,
          count: 1,
          name: { $ifNull: ['$doc.name', '$doc.title'] },
          type: '$doc.type',
          kind: { $literal: kind },
        },
      },
    ]);
  const byAuthor = (field) => [{ $match: made }, { $project: { by: `$${field}` } }];
  const [features, added, places, stalls, listings, people] = await Promise.all([
    DayCount.aggregate([
      { $match: { ...inPeriod, type: 'feature' } },
      { $group: { _id: '$key', count: { $sum: '$count' } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    Promise.all(
      MODULE_NAMES.map(async (module) => {
        const { kind, type } = MODULES[module];
        return { module, count: await KINDS[kind].Model.countDocuments({ ...made, ...(type && { type }) }) };
      }),
    ),
    mostViewed('place'),
    mostViewed('stall'),
    mostViewed('listing'),
    can(viewer, 'users.view')
      ? Post.aggregate([
          ...byAuthor('authorId'),
          { $unionWith: { coll: Comment.collection.name, pipeline: byAuthor('authorId') } },
          { $unionWith: { coll: Listing.collection.name, pipeline: byAuthor('ownerId') } },
          { $group: { _id: '$by', count: { $sum: 1 } } },
          { $sort: { count: -1, _id: 1 } },
          { $limit: TOP },
          { $lookup: { from: User.collection.name, localField: '_id', foreignField: '_id', as: 'user' } },
          { $unwind: '$user' },
          { $project: { _id: 0, id: '$_id', count: 1, name: '$user.name' } },
        ])
      : null,
  ]);
  return {
    features: features.map(({ _id, count }) => ({ module: _id, count })),
    added: added.sort((a, b) => b.count - a.count),
    businesses: [...places, ...stalls].sort((a, b) => b.count - a.count).slice(0, TOP),
    listings,
    people,
  };
}
