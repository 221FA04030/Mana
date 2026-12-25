import { t, words } from '../../i18n/t.js';

/** Content an admin approves: where each kind lives in the API and on the site. */
export const KINDS = {
  place: {
    get noun() {
      return t('common.place');
    },
    api: '/places',
    page: '/places',
    list: 'places',
    key: 'place',
  },
  event: {
    get noun() {
      return t('common.event');
    },
    api: '/events',
    page: '/events',
    list: 'events',
    key: 'event',
  },
  job: {
    get noun() {
      return t('jobs.job');
    },
    api: '/jobs',
    page: '/jobs',
    list: 'jobs',
    key: 'job',
  },
  stall: {
    get noun() {
      return t('admin.foodStall');
    },
    api: '/street-food',
    page: '/street-food',
    list: 'stalls',
    key: 'stall',
  },
  promotion: {
    get noun() {
      return t('common.promotion');
    },
    api: '/promotions',
    page: '/offers',
    list: 'promotions',
    key: 'promotion',
  },
};

export const STATUS = words({
  pending: 'common.waitingForApproval',
  approved: 'common.live',
  rejected: 'common.needsChanges',
  hidden: 'common.hiddenByAnAdmin',
});

/** Visitors get no `review`: what they can open is live. */
export const isLive = (item) => !item.review || item.review.status === 'approved';
