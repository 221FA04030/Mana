import { CONTENT } from '../../config/content.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { isRental } from '../../config/rentals.js';
import { formatDay } from '../../lib/format.js';
import { KINDS } from '../review/kinds.js';

/** What can be followed from being sent in to being live: where its answer comes from and is kept. */
export const SUBMITTED = { listing: { api: '/listings', key: 'listing', list: 'listings' }, ...KINDS };

export const trackPath = (kind, id) => `/submissions/${kind}/${id}`;

/**
 * Where a form leads once the API has saved the item: to the success screen for something new or waiting to be
 * checked, and to its own page after an edit that is live at once. Someone else's item always opens its page.
 */
export function afterSaving(kind, item, isNew) {
  const isWaiting = (item.review?.status ?? item.status) === 'pending';
  if (item.isMine && (isNew || isWaiting)) return [trackPath(kind, item.id), { justSent: true }];
  return [`${CONTENT[kind].page}/${item.id}`, undefined];
}

const vehicle = (type) => ({
  title: 'Your vehicle is submitted!',
  review: 'Our team will review your listing before it becomes visible to renters.',
  another: { to: `/listings/new?type=${type}`, label: 'Add Another Listing' },
});
const WORDS = {
  bike: vehicle('bike'),
  car: vehicle('car'),
  product: {
    title: 'Your item is submitted!',
    review: 'Our team will review your listing before it becomes visible to buyers.',
    another: { to: '/listings/new?type=product', label: 'Post Another Item' },
  },
  house: {
    title: 'Your property is submitted!',
    review: 'Our team will review your listing before it becomes visible to tenants.',
    another: { to: '/listings/new?type=house', label: 'Post Another Property' },
  },
};

/** The same few facts about any kind, all from the API. */
export function toSubmission(kind, item) {
  const isListing = kind === 'listing';
  const record = isListing ? { ...item, note: item.reviewNote } : item.review;
  const { status, note, submittedAt, reviewedAt } = record;
  const isLive = isListing ? ['active', 'closed'].includes(status) : status === 'approved';
  const type = isListing ? LISTING_TYPES[item.type] : null;
  const page = `${CONTENT[kind].page}/${item.id}`;
  const isBike = isListing && isRental(item.type);
  const isRefused = ['rejected', 'hidden'].includes(status);
  return {
    kind,
    noun: CONTENT[kind].noun,
    name: item.title ?? item.name,
    photo: item.photos?.[0]?.url,
    page,
    status,
    note,
    submittedAt: submittedAt ?? item.createdAt,
    reviewedAt,
    /** Some listings have a success screen in their own words. */
    words: (isListing && WORDS[item.type]) || null,
    isPending: status === 'pending',
    isLive,
    isRefused,
    /** Some listings go live without anyone checking them: then nobody "approved" them. */
    wasChecked: !isListing || isBike || !isLive || Boolean(reviewedAt),
    /** A listing for sale that a moderator hid stays hidden, whatever is changed. */
    canResend: status === 'rejected' || (status === 'hidden' && (!isListing || isBike)),
    /** Approved, but its first day is still to come. */
    startsAt: isLive && kind === 'promotion' && new Date(item.startsAt) > new Date() ? item.startsAt : null,
    isOver: isLive && Boolean(item.endsAt) && new Date(item.endsAt) <= new Date(),
    closed: status === 'closed' ? type.closed : null,
    tab: isListing ? (item.type === 'product' ? 'listings' : 'rentals') : KINDS[kind].list,
  };
}

/** The timeline: each step is 'done', 'now' (waiting), 'failed' or 'next'. */
export function stepsOf(s) {
  const sent = {
    key: 'sent',
    title: 'Submitted',
    text: 'Your details were received successfully.',
    state: 'done',
    at: s.submittedAt,
  };
  const published = {
    key: 'published',
    title: s.words ? 'Live' : 'Published',
    text: `Your ${s.noun} is now visible to users.`,
    state: 'done',
  };
  if (s.closed) published.text = `It was published. It is now marked "${s.closed}" and only you can see it.`;
  if (s.isOver) published.text = 'It was published, and has now ended.';
  if (s.startsAt)
    Object.assign(published, { state: 'now', text: `It will be visible from ${formatDay(s.startsAt)}.` });
  if (!s.wasChecked) return [sent, published];

  const review = {
    key: 'review',
    title: 'Under Review',
    text: s.isPending ? 'Waiting for admin approval.' : 'An admin has checked your submission.',
    state: s.isPending ? 'now' : 'done',
  };
  if (s.isRefused) {
    const refused = {
      key: 'refused',
      title: s.status === 'hidden' ? 'Hidden by an admin' : 'Rejected',
      text: 'It is not visible to users.',
      state: 'failed',
      at: s.reviewedAt,
    };
    return [sent, review, refused];
  }
  const approved = {
    key: 'approved',
    title: 'Approved',
    text: s.isPending ? 'An admin approves your submission.' : 'An admin approved your submission.',
    state: s.isPending ? 'next' : 'done',
    at: s.isPending ? null : s.reviewedAt,
  };
  if (s.isPending)
    Object.assign(published, { state: 'next', text: `Your ${s.noun} becomes visible to users.` });
  return [sent, review, approved, published];
}
