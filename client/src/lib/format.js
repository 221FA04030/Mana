const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** 145000 -> "₹1,45,000" */
export const formatPrice = (amount) => rupees.format(amount);

export function timeAgo(iso, now = Date.now()) {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / (24 * 60))}d ago`;
}

const IST = { timeZone: 'Asia/Kolkata' };
const eventDay = new Intl.DateTimeFormat('en-US', { ...IST, month: 'short', day: 'numeric' });
const eventTime = new Intl.DateTimeFormat('en-US', { ...IST, hour: 'numeric', minute: '2-digit' });

/** "Dec 26 · 6:00 PM", always in Tenali's time zone. */
export const formatEventTime = (iso) =>
  `${eventDay.format(new Date(iso))} · ${eventTime.format(new Date(iso))}`;

/** Joins the parts that exist: missing details never leave a stray separator. */
export const joinParts = (...parts) => parts.filter(Boolean).join(' · ');

const fullDay = new Intl.DateTimeFormat('en-GB', { ...IST, day: 'numeric', month: 'short', year: 'numeric' });
const weekday = new Intl.DateTimeFormat('en-GB', { ...IST, weekday: 'short' });

/** "26 Dec 2026", in Tenali's time zone. */
export const formatDay = (iso) => fullDay.format(new Date(iso));

/** "Sat, 26 Dec 2026, 6:00 PM to 9:00 PM"; the end day is named only when it differs. */
export function formatEventSpan(startsAt, endsAt) {
  const moment = (iso) =>
    `${weekday.format(new Date(iso))}, ${formatDay(iso)}, ${eventTime.format(new Date(iso))}`;
  const isSameDay = formatDay(startsAt) === formatDay(endsAt);
  return `${moment(startsAt)} to ${isSameDay ? eventTime.format(new Date(endsAt)) : moment(endsAt)}`;
}

const dayNumber = new Intl.DateTimeFormat('en-GB', { ...IST, day: 'numeric' });
const shortMonth = new Intl.DateTimeFormat('en-GB', { ...IST, month: 'short' });

/** The pieces of a date for a calendar-style block, in Tenali's time zone. */
export function dateParts(iso) {
  const date = new Date(iso);
  return {
    day: dayNumber.format(date),
    month: shortMonth.format(date),
    weekday: weekday.format(date),
    time: eventTime.format(date),
  };
}
