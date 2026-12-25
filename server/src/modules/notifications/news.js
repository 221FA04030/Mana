import { REVIEW } from '../../db/fields.js';
import { Announcement } from '../announcements/announcement.model.js';
import { Event } from '../events/event.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { withLiveTarget } from '../promotions/promotions.service.js';
import { isOn, readSettings } from '../settings/settings.js';

const LOCALES = { en: 'en-IN', te: 'te-IN' };
/** Push messages are shown by the browser, which cannot ask the app for its words. */
const WORDS = {
  en: {
    new: 'New Event in Tenali!',
    changed: 'Event updated',
    reminder: 'Coming up soon',
    offer: 'New offer',
    promotion: 'New promotion',
    important: 'Important',
    urgent: 'Urgent',
  },
  te: {
    new: 'తెనాలిలో కొత్త ఈవెంట్!',
    changed: 'ఈవెంట్‌లో మార్పు',
    reminder: 'త్వరలో ప్రారంభం',
    offer: 'కొత్త ఆఫర్',
    promotion: 'కొత్త ప్రమోషన్',
    important: 'ముఖ్యమైనది',
    urgent: 'అత్యవసరం',
  },
};
const LONGEST = 180;
const short = (text = '') => (text.length > LONGEST ? `${text.slice(0, LONGEST - 1).trimEnd()}…` : text);

const moment = (date, language) =>
  new Intl.DateTimeFormat(LOCALES[language], {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

const NEW_EVENT = {
  en: (name, day) => `${name} is happening on ${day}. Check out the event on ManaTenali.`,
  te: (name, day) => `${name} – ${day}. ManaTenaliలో ఈవెంట్ చూడండి.`,
};
const dayOf = (date, language) =>
  new Intl.DateTimeFormat(language === 'en' ? 'en-US' : LOCALES[language], {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'long',
  }).format(date);

function eventWords(doc, reason, language) {
  const title = WORDS[language][reason];
  if (reason === 'new') return { title, body: NEW_EVENT[language](doc.name, dayOf(doc.startsAt, language)) };
  return { title: `${title}: ${doc.name}`, body: `${moment(doc.startsAt, language)} · ${doc.venue}` };
}

async function eventNews({ targetId, reason, facts }, settings) {
  const now = new Date();
  const doc = isOn(settings, 'events') && (await Event.findById(targetId).lean());
  if (!doc || doc.status !== REVIEW.APPROVED || doc.endsAt <= now) return null;
  // A reminder for a time the event no longer has: the new time has a reminder of its own.
  if (reason === 'reminder' && (doc.startsAt <= now || doc.startsAt.toISOString() !== facts?.startsAt))
    return null;
  return {
    name: doc.name,
    url: `/events/${targetId}`,
    // Whoever added it hears that it is published, like everyone else, but not of a change to it.
    leaveOut: reason === 'new' ? undefined : doc.ownerId,
    words: (language) => eventWords(doc, reason, language),
  };
}

async function promotionNews({ targetId, type }, settings) {
  const now = new Date();
  const doc = isOn(settings, 'offers') && (await Promotion.findById(targetId).lean());
  if (!doc || doc.status !== REVIEW.APPROVED || doc.startsAt > now || doc.endsAt <= now) return null;
  if (!(await withLiveTarget([doc])).length) return null; // the place or event it is for is gone
  return {
    name: doc.title,
    url: `/offers/${targetId}`,
    leaveOut: doc.ownerId,
    words: (language) => ({
      title: `${WORDS[language][type]}: ${doc.title}`,
      body: short([doc.businessName, doc.subtitle].filter(Boolean).join(' · ')),
    }),
  };
}

async function announcementNews({ targetId }) {
  const doc = await Announcement.findById(targetId).lean();
  if (doc?.status !== 'sending') return null; // withdrawn meanwhile
  const priority = doc.priority ?? 'normal';
  return {
    name: doc.title,
    url: `/announcements/${targetId}`,
    priority,
    audience: doc.audience,
    senderId: doc.sentBy ?? doc.createdBy,
    words: (language) => ({
      title: priority === 'normal' ? doc.title : `${WORDS[language][priority]}: ${doc.title}`,
      body: short(doc.body),
    }),
  };
}

/** What to tell people about a broadcast as things are now, or null when there is nothing to tell any more. */
export async function readNews(job) {
  if (job.kind === 'announcement') return announcementNews(job);
  const settings = await readSettings();
  return job.kind === 'event' ? eventNews(job, settings) : promotionNews(job, settings);
}
