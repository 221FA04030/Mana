/** Content an admin approves: where each kind lives in the API and on the site. */
export const KINDS = {
  place: { noun: 'place', api: '/places', page: '/places', list: 'places', key: 'place' },
  /** Only bikes and cars: other listings go live unchecked. */
  listing: { noun: 'listing', api: '/listings', page: '/listings', list: 'listings', key: 'listing' },
  event: { noun: 'event', api: '/events', page: '/events', list: 'events', key: 'event' },
  promotion: { noun: 'promotion', api: '/promotions', page: '/offers', list: 'promotions', key: 'promotion' },
};

export const STATUS = {
  pending: 'Waiting for approval',
  approved: 'Live',
  rejected: 'Needs changes',
  hidden: 'Hidden by an admin',
};

/** Visitors get no `review`: what they can open is live. */
export const isLive = (item) => !item.review || item.review.status === 'approved';
