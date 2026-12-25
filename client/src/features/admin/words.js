import { counted, words } from '../../i18n/t.js';
import { inLanguage } from '../../lib/locale.js';

/** What the API's names are called on the admin pages. */
export const STATUS = words({
  published: ['common.live', 'green'],
  active: ['common.live', 'green'],
  approved: ['common.live', 'green'],
  closed: ['admin.soldOrRented', 'gray'],
  ended: ['common.ended', 'gray'],
  pending: ['admin.waiting2', 'amber'],
  rejected: ['common.needsChanges', 'red'],
  hidden: ['common.hidden', 'gray'],
  suspended: ['admin.suspended', 'red'],
});
export const USER_STATUS = words({
  active: ['common.active', 'green'],
  suspended: ['admin.suspended', 'red'],
});
export const DRAFTS = words({
  draft: ['admin.draft', 'gray'],
  sending: ['admin.sending', 'amber'],
  sent: ['admin.sent', 'green'],
  failed: ['admin.failed', 'red'],
  withdrawn: ['admin.withdrawn', 'red'],
});
export const RESULTS = words({
  success: ['admin.done', 'green'],
  denied: ['admin.refused', 'red'],
  failed: ['admin.failed', 'amber'],
});
export const CASES = words({
  new: ['common.new', 'red'],
  reviewing: ['admin.underReview', 'amber'],
  resolved: ['admin.resolved', 'green'],
  rejected: ['common.rejected', 'gray'],
});
export const KIND_NOUN = words({
  post: 'common.post',
  listing: 'common.listing2',
  place: 'common.place2',
  event: 'common.event2',
  job: 'admin.job',
  stall: 'admin.foodStall2',
  promotion: 'common.offer',
  comment: 'admin.comment',
  user: 'admin.person',
});

const ACTIONS = words({
  'access.denied': 'admin.triedSomethingNotAllowed',
  'account.password': 'admin.changedTheirOwnPassword',
  'analytics.export': 'admin.downloadedAnalytics',
  'announcement.archive': 'admin.archivedAnAnnouncement',
  'announcement.create': 'admin.wroteAnAnnouncement',
  'announcement.delete': 'admin.deletedAnAnnouncementDraft',
  'announcement.send': 'admin.sentAnAnnouncement',
  'announcement.unarchive': 'admin.broughtBackAnAnnouncement',
  'announcement.withdraw': 'admin.withdrewAnAnnouncement',
  'audit.export': 'admin.downloadedTheAuditLog',
  'comment.delete': 'admin.deletedAComment',
  'content.approve': 'common.approved',
  'content.available': 'admin.markedAvailable',
  'content.carousel': 'admin.changedItsPlaceInThe',
  'content.close': 'admin.markedSoldOrRented',
  'content.create': 'admin.added',
  'content.delete': 'admin.deleted',
  'content.feature': 'admin.featured',
  'content.hide': 'admin.hid',
  'content.reject': 'admin.sentBack',
  'content.reopen': 'admin.listedAgain',
  'content.restore': 'admin.broughtBack',
  'content.unavailable': 'admin.markedNotAvailable',
  'review.delete': 'admin.deletedACustomerReviewOf',
  'content.unfeature': 'admin.noLongerFeatured',
  'content.update': 'common.edited',
  'report.rejected': 'admin.rejectedAReport',
  'report.resolved': 'admin.resolvedAReport',
  'report.reviewing': 'admin.startedReviewingAReport',
  'role.assign': 'admin.changedARole',
  'role.create': 'admin.createdARole',
  'role.delete': 'admin.deletedARole',
  'role.update': 'admin.changedWhatARoleMay',
  'settings.update': 'admin.changedSettings',
  'sight.create': 'admin.addedAPlaceToHome',
  'sight.delete': 'admin.deletedAPlaceFromHome',
  'sight.publish': 'admin.publishedAPlaceOnHome',
  'sight.unpublish': 'admin.tookAPlaceOffHome',
  'sight.update': 'admin.editedAPlaceOnHome',
  'user.assign': 'admin.triedToChangeARole',
  'user.create': 'admin.createdAnAccount',
  'user.delete': 'admin.deletedAnAccount',
  'user.reactivate': 'admin.reactivatedAnAccount',
  'user.sign_out': 'admin.signedSomeoneOut',
  'user.suspend': 'admin.suspendedAnAccount',
  'user.unverify': 'admin.removedVerification',
  'user.update': 'admin.editedAnAccount',
  'user.verify': 'admin.verifiedAnAccount',
});
/** An action nobody has named here still reads: "role.copy" is "Role copy". */
export const actionName = (action) =>
  ACTIONS[action] ?? (action.charAt(0).toUpperCase() + action.slice(1)).replace(/[._]/g, ' ');

export const AUDIT_GROUPS = words({
  '': 'admin.everything',
  user: 'admin.accounts',
  role: 'admin.roles',
  content: 'admin.content',
  comment: 'common.comments2',
  report: 'admin.reports',
  announcement: 'admin.announcements',
  sight: 'admin.places',
  settings: 'settings.title',
  access: 'admin.refusedAttempts',
});

const number = inLanguage(Intl.NumberFormat, 'en-IN');
export const formatNumber = (value) => (value === null || value === undefined ? '-' : number(value));

/** 5400000 -> "1.5 hours", the way people say how long something took. */
export function formatDuration(ms) {
  const hours = ms / 3_600_000;
  if (hours < 1) return counted(0, 'minutes', 'minutes', Math.max(1, Math.round(ms / 60_000)));
  const isDays = hours >= 48;
  const rounded = Math.round((isDays ? hours / 24 : hours) * 10) / 10;
  return isDays ? counted(rounded, 'day', 'days') : counted(rounded, 'hour', 'hours');
}

export { formatMoment } from '../../lib/format.js';

/** What a permission lets someone do: the part after the dot in "users.view". */
export const ACTION_NAMES = words({
  view: 'common.view',
  create: 'admin.add',
  update: 'admin.edit',
  edit: 'admin.edit',
  delete: 'common.delete',
  approve: 'admin.approveAndHide',
  moderate: 'admin.hideAndBringBack',
  verify: 'admin.verify',
  suspend: 'admin.suspend',
  investigate: 'admin.investigate',
  resolve: 'admin.resolve',
  send: 'common.send',
  export: 'admin.download',
  assign: 'admin.giveToPeople',
});

/** The part of the site or the admin a permission is about: the part before the dot. */
export const GROUP_NAMES = words({
  users: 'admin.users',
  community: 'navigation.community',
  marketplace: 'common.buyAndSell',
  bikes: 'common.bikeRentals',
  cars: 'common.carRentals',
  houses: 'common.houseRentals',
  restaurants: 'common.restaurants',
  streetfood: 'common.streetFood',
  hotels: 'common.hotels',
  services: 'common.services',
  businesses: 'common.businesses',
  jobs: 'common.jobs',
  events: 'common.events',
  offers: 'admin.offersAndAds',
  sights: 'admin.places',
  reports: 'admin.reports',
  announcements: 'admin.announcements',
  analytics: 'admin.analytics',
  roles: 'admin.roles',
  settings: 'settings.title',
  audit: 'admin.auditLogs',
});
