import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { findDocs, KINDS } from '../content/kinds.js';
import { withLiveTarget } from '../promotions/promotions.service.js';
import { CATEGORIES } from './categories.js';

/** Words that say nothing about what is wanted: "best street food in Tenali" means "street food". */
const FILLER = new Set(
  'a an the in at of for to and or me my near nearby best good upcoming tenali'.split(' '),
);
const MOST_WORDS = 6;
const PER_CATEGORY = 6;

/** "Rentals" and "rental", "bikes" and "bike" should meet. */
const stem = (word) => (word.length > 3 ? word.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : word);
const split = (text) =>
  text
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

export const toWords = (query) =>
  split(query)
    .filter((word) => !FILLER.has(word))
    .slice(0, MOST_WORDS)
    .map(stem);

const NAMES = Object.fromEntries(CATEGORIES.map(({ key, words }) => [key, split(words).map(stem)]));
const namesCategory = (word, key) => word.length > 1 && NAMES[key].some((name) => name.startsWith(word));

function currentOnly(kind, now) {
  if (kind === 'event') return { endsAt: { $gt: now } };
  if (kind === 'promotion') return { startsAt: { $lte: now }, endsAt: { $gt: now } };
  return {};
}

/** What is wanted beyond the category's own name. No words left means everything in the category. */
async function searchCategory({ key, kind, filter }, words, config, now) {
  const wanted = words.filter((word) => !namesCategory(word, key)).join(' ');
  const { Model, live, toCard } = KINDS[kind];
  const query = Model.find({
    status: live,
    ...filter,
    ...currentOnly(kind, now),
    ...wordFilter(wanted, WORD_FIELDS[kind]),
  })
    .sort(kind === 'event' ? { startsAt: 1 } : { createdAt: -1 })
    .limit(PER_CATEGORY + 1);
  let docs = await findDocs(kind, query);
  if (kind === 'promotion') docs = await withLiveTarget(docs);
  return {
    category: key,
    kind,
    isNamed: words.every((word) => namesCategory(word, key)),
    wanted,
    items: docs.slice(0, PER_CATEGORY).map((doc) => toCard(doc, config)),
    hasMore: docs.length > PER_CATEGORY,
  };
}

/** Results by category: the ones the words name come first. */
export async function search(q, config, now = new Date()) {
  const words = toWords(q);
  if (!words.length) return [];
  const groups = await Promise.all(
    CATEGORIES.map((category) => searchCategory(category, words, config, now)),
  );
  return groups.filter(({ items, isNamed }) => items.length || isNamed).sort((a, b) => b.isNamed - a.isNamed);
}
