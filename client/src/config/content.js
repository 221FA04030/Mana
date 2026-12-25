import { t } from '../i18n/t.js';

/** Everything people publish: its page, and what to call it. The keys are the API's `kind`. */
export const CONTENT = {
  post: {
    page: '/posts',
    get noun() {
      return t('options.post');
    },
  },
  listing: {
    page: '/listings',
    get noun() {
      return t('common.listing');
    },
  },
  place: {
    page: '/places',
    get noun() {
      return t('common.place');
    },
  },
  event: {
    page: '/events',
    get noun() {
      return t('common.event');
    },
  },
  job: {
    page: '/jobs',
    get noun() {
      return t('jobs.job');
    },
  },
  stall: {
    page: '/street-food',
    get noun() {
      return t('admin.foodStall');
    },
  },
  promotion: {
    page: '/offers',
    get noun() {
      return t('common.promotion');
    },
  },
};
