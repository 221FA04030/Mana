import { t } from '../i18n/t.js';
import { inLanguage } from './locale.js';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** 145000 -> "₹1,45,000" */
export const formatPrice = (amount) => rupees.format(amount);

export function timeAgo(iso, now = Date.now()) {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return t('common.justNow');
  if (minutes < 60) return t('common.minutesMAgo', { minutes });
  if (minutes < 24 * 60) return t('common.minutesHAgo', { minutes: Math.floor(minutes / 60) });
  return t('common.minutesDAgo', { minutes: Math.floor(minutes / (24 * 60)) });
}

const IST = { timeZone: 'Asia/Kolkata' };
const eventDay = inLanguage(Intl.DateTimeFormat, 'en-US', { ...IST, month: 'short', day: 'numeric' });
const eventTime = inLanguage(Intl.DateTimeFormat, 'en-US', { ...IST, hour: 'numeric', minute: '2-digit' });

/** "Dec 26 · 6:00 PM", always in Tenali's time zone. */
export const formatEventTime = (iso) => `${eventDay(new Date(iso))} · ${eventTime(new Date(iso))}`;

/** "6:00 PM", in Tenali's time zone. */
export const formatTime = (iso) => eventTime(new Date(iso));

/** "Dec 26", in Tenali's time zone. */
export const formatShortDay = (iso) => eventDay(new Date(iso));

const month = inLanguage(Intl.DateTimeFormat, 'en-US', { ...IST, month: 'short' });
const dayOfMonth = inLanguage(Intl.DateTimeFormat, 'en-US', { ...IST, day: 'numeric' });
/** { month: "Dec", day: "26" }, for a calendar leaf. */
export const dayAndMonth = (iso) => ({ month: month(new Date(iso)), day: dayOfMonth(new Date(iso)) });

/** "Jan 10 – Jan 14", or "Jan 10" when it is over the same day. */
export const formatDates = (startsAt, endsAt) =>
  [...new Set([startsAt, endsAt].filter(Boolean).map(formatShortDay))].join(' – ');

/** "+919876543210" -> "+91 98765 43210"; a number of another shape stays as it is. */
export const formatPhone = (phone) => phone.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');

/** Joins the parts that exist: missing details never leave a stray separator. */
export const joinParts = (...parts) => parts.filter(Boolean).join(' · ');

const fullDay = inLanguage(Intl.DateTimeFormat, 'en-GB', {
  ...IST,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const weekday = inLanguage(Intl.DateTimeFormat, 'en-GB', { ...IST, weekday: 'short' });

/** "26 Dec 2026", in Tenali's time zone. */
export const formatDay = (iso) => fullDay(new Date(iso));

/** "Sat, 26 Dec 2026, 6:00 PM to 9:00 PM"; the end day is named only when it differs. */
export function formatEventSpan(startsAt, endsAt) {
  const moment = (iso) => `${weekday(new Date(iso))}, ${formatDay(iso)}, ${eventTime(new Date(iso))}`;
  const isSameDay = formatDay(startsAt) === formatDay(endsAt);
  return t('common.fromTo', {
    from: moment(startsAt),
    to: isSameDay ? eventTime(new Date(endsAt)) : moment(endsAt),
  });
}

const dayAndTime = inLanguage(Intl.DateTimeFormat, 'en-GB', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});
/** "22 Dec 2026, 7:15 pm", on Tenali's clock. */
export const formatMoment = (iso) => dayAndTime(new Date(iso));
