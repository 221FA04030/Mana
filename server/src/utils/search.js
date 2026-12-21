const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A filter where every word must appear in at least one of the fields. Empty when there are no words. */
export function wordFilter(q = '', fields) {
  const words = q.split(/\s+/).filter(Boolean);
  if (!words.length) return {};
  const inAnyField = (pattern) => ({ $or: fields.map((field) => ({ [field]: pattern })) });
  return { $and: words.map((word) => inAnyField(new RegExp(escapeRegex(word), 'i'))) };
}
