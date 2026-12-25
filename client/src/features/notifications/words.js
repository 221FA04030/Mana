import { t, words } from '../../i18n/t.js';

export const NEWS_ICONS = {
  event: 'celebration',
  offer: 'sell',
  promotion: 'storefront',
  announcement: 'campaign',
};
const LABELS = words({
  offer: 'notifications.newOffer',
  promotion: 'notifications.newPromotion',
  announcement: 'notifications.announcement',
});
const EVENT_LABELS = words({
  new: 'notifications.newEvent',
  changed: 'notifications.eventUpdated',
  reminder: 'notifications.comingUpSoon',
});
/** What kind of news it is: "New offer", "Event updated". */
export const labelOf = ({ type, reason }) => (type === 'event' ? EVENT_LABELS[reason] : LABELS[type]);

export const ANNOUNCEMENT_TYPES = words({
  general: 'notifications.generalAnnouncement',
  update: 'notifications.importantUpdate',
  service: 'notifications.serviceNotice',
  community: 'notifications.communityAnnouncement',
});
export const PRIORITIES = words({
  normal: 'notifications.normal',
  important: 'notifications.important',
  urgent: 'notifications.urgent',
});
/** How each priority looks; ordinary news has no mark. */
export const PRIORITY_TONES = { important: 'amber', urgent: 'red' };

/** Where a line in the list leads. */
export const pageOf = ({ type, targetId }) =>
  `${{ event: '/events', announcement: '/announcements' }[type] ?? '/offers'}/${targetId}`;

export const goneTitle = () => t('notifications.notAvailableNow');
