import { dayInTenali } from '../../utils/tenaliTime.js';
import { moduleOf } from '../access/permissions.js';
import { User } from '../users/user.model.js';
import { ActiveDay, DayCount } from './analytics.model.js';

const FIVE_MINUTES = 5 * 60 * 1000;
/** Someone counts as online while their last request is at most this old. */
export const ONLINE_MS = FIVE_MINUTES;

/** Counting must never slow down or fail what is counted. */
const quietly = (work) => work.catch((err) => console.error('Not counted:', err.message));

export function count(type, key = '', now = new Date()) {
  const row = { day: dayInTenali(now), type, key };
  return quietly(
    DayCount.updateOne(row, { $inc: { count: 1 }, $setOnInsert: { at: now } }, { upsert: true }).exec(),
  );
}

/** Remembers that this person is here, at most once every few minutes. */
export function touch(user, now = new Date()) {
  if (user.lastActiveAt && now - user.lastActiveAt < FIVE_MINUTES) return undefined;
  user.lastActiveAt = now;
  const row = { day: dayInTenali(now), userId: user._id };
  return quietly(
    Promise.all([
      User.updateOne({ _id: user._id }, { lastActiveAt: now }, { timestamps: false }).exec(),
      ActiveDay.updateOne(row, { $setOnInsert: { at: now } }, { upsert: true }).exec(),
    ]),
  );
}

const LISTS = {
  posts: 'post',
  listings: 'listing',
  places: 'place',
  events: 'event',
  promotions: 'promotion',
  jobs: 'job',
  'street-food': 'stall',
};

/** What opening this address means: [type, key], or null when it is not worth counting. */
function meaning({ path, query }) {
  const [, first, id, ...more] = path.split('/');
  if (more.length || (query.page && query.page !== '1')) return null;
  if (!id) {
    if (first === 'home') return ['feature', 'home'];
    if (first === 'search') return query.q ? ['search'] : null;
    if (first === 'listings' && query.group) return ['feature', 'rentals']; // bikes and cars together
    const module = LISTS[first] && moduleOf(LISTS[first], query.type);
    return module ? ['feature', module] : null;
  }
  return LISTS[first] && /^[0-9a-f]{24}$/.test(id) ? ['view', `${LISTS[first]}:${id}`] : null;
}

/** Middleware for /api/v1: counts opened lists, searches and pages once they have been answered. */
export function countUse(req, res, next) {
  const what = req.method === 'GET' && meaning({ path: req.path, query: req.query });
  if (what) res.once('finish', () => res.statusCode < 300 && count(...what));
  next();
}
