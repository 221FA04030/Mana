/** The fields a word may appear in. Lists and the main search share them, so "See all" shows what search found. */
export const WORD_FIELDS = {
  post: ['text', 'locality'],
  listing: ['title', 'description', 'locality', 'address'],
  place: ['name', 'category', 'knownFor', 'description', 'locality', 'address'],
  event: ['name', 'description', 'venue', 'locality'],
  job: ['title', 'company', 'category', 'description', 'locality'],
  stall: ['name', 'vendorName', 'category', 'items.name', 'description', 'locality', 'address'],
  promotion: ['title', 'subtitle'],
  comment: ['text'],
  user: ['name', 'email'], // for staff only: members cannot search for people
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A filter where every word must appear in at least one of the fields. Empty when there are no words. */
export function wordFilter(q = '', fields) {
  const words = q.split(/\s+/).filter(Boolean);
  if (!words.length) return {};
  const inAnyField = (pattern) => ({ $or: fields.map((field) => ({ [field]: pattern })) });
  return { $and: words.map((word) => inAnyField(new RegExp(escapeRegex(word), 'i'))) };
}
