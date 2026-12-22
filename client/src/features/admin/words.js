/** What the API's names are called on the admin pages. */
export const STATUS = {
  published: ['Live', 'green'],
  active: ['Live', 'green'],
  approved: ['Live', 'green'],
  closed: ['Sold or rented', 'gray'],
  ended: ['Ended', 'gray'],
  pending: ['Waiting', 'amber'],
  rejected: ['Needs changes', 'red'],
  hidden: ['Hidden', 'gray'],
  suspended: ['Suspended', 'red'],
};
export const USER_STATUS = { active: ['Active', 'green'], suspended: ['Suspended', 'red'] };
export const DRAFTS = {
  draft: ['Draft', 'gray'],
  sending: ['Sending', 'amber'],
  sent: ['Sent', 'green'],
  withdrawn: ['Withdrawn', 'red'],
};
export const RESULTS = {
  success: ['Done', 'green'],
  denied: ['Refused', 'red'],
  failed: ['Failed', 'amber'],
};
export const CASES = {
  new: ['New', 'red'],
  reviewing: ['Under review', 'amber'],
  resolved: ['Resolved', 'green'],
  rejected: ['Rejected', 'gray'],
};
export const KIND_NOUN = {
  post: 'Post',
  listing: 'Listing',
  place: 'Place',
  event: 'Event',
  promotion: 'Offer',
  comment: 'Comment',
  user: 'Person',
};

const ACTIONS = {
  'access.denied': 'Tried something not allowed',
  'account.password': 'Changed their own password',
  'analytics.export': 'Downloaded analytics',
  'announcement.create': 'Wrote an announcement',
  'announcement.delete': 'Deleted an announcement draft',
  'announcement.send': 'Sent an announcement',
  'announcement.withdraw': 'Withdrew an announcement',
  'audit.export': 'Downloaded the audit log',
  'comment.delete': 'Deleted a comment',
  'content.approve': 'Approved',
  'content.available': 'Marked available',
  'content.carousel': 'Changed its place in the carousel',
  'content.close': 'Marked sold or rented',
  'content.create': 'Added',
  'content.delete': 'Deleted',
  'content.feature': 'Featured',
  'content.hide': 'Hid',
  'content.reject': 'Sent back',
  'content.reopen': 'Listed again',
  'content.restore': 'Brought back',
  'content.unavailable': 'Marked not available',
  'content.unfeature': 'No longer featured',
  'content.update': 'Edited',
  'report.rejected': 'Rejected a report',
  'report.resolved': 'Resolved a report',
  'report.reviewing': 'Started reviewing a report',
  'role.assign': 'Changed a role',
  'role.create': 'Created a role',
  'role.delete': 'Deleted a role',
  'role.update': 'Changed what a role may do',
  'settings.update': 'Changed settings',
  'user.assign': 'Tried to change a role',
  'user.create': 'Created an account',
  'user.delete': 'Deleted an account',
  'user.reactivate': 'Reactivated an account',
  'user.sign_out': 'Signed someone out',
  'user.suspend': 'Suspended an account',
  'user.unverify': 'Removed verification',
  'user.update': 'Edited an account',
  'user.verify': 'Verified an account',
};
/** An action nobody has named here still reads: "role.copy" is "Role copy". */
export const actionName = (action) =>
  ACTIONS[action] ?? (action.charAt(0).toUpperCase() + action.slice(1)).replace(/[._]/g, ' ');

export const AUDIT_GROUPS = {
  '': 'Everything',
  user: 'Accounts',
  role: 'Roles',
  content: 'Content',
  comment: 'Comments',
  report: 'Reports',
  announcement: 'Announcements',
  settings: 'Settings',
  access: 'Refused attempts',
};

const number = new Intl.NumberFormat('en-IN');
export const formatNumber = (value) => (value === null || value === undefined ? '-' : number.format(value));

/** 5400000 -> "1.5 hours", the way people say how long something took. */
export function formatDuration(ms) {
  const hours = ms / 3_600_000;
  if (hours < 1) return `${Math.max(1, Math.round(ms / 60_000))} min`;
  const [value, unit] = hours < 48 ? [hours, 'hour'] : [hours / 24, 'day'];
  const rounded = Math.round(value * 10) / 10;
  return `${rounded} ${unit}${rounded === 1 ? '' : 's'}`;
}

const moment = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
/** "22 Dec 2026, 7:15 pm", on Tenali's clock. */
export const formatMoment = (iso) => moment.format(new Date(iso));
