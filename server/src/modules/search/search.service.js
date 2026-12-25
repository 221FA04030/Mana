import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { currentOnly, findDocs, KINDS } from '../content/kinds.js';
import { withLiveTarget } from '../promotions/promotions.service.js';
import { withLikes } from '../providers/engagement.service.js';
import { findProviders } from '../providers/ranking.js';
import { withoutBlocked } from '../users/blocks.service.js';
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

/** What is wanted beyond the category's own name. No words left means everything in the category. */
async function searchCategory({ key, kind, filter }, words, config, { now, viewer }) {
  const wanted = words.filter((word) => !namesCategory(word, key)).join(' ');
  const { Model, owner, live, toCard } = KINDS[kind];
  const query = Model.find({
    status: live,
    ...filter,
    ...(await withoutBlocked(viewer, owner)),
    ...currentOnly(kind, now),
    ...wordFilter(wanted, WORD_FIELDS[kind]),
  })
    .sort(kind === 'event' ? { startsAt: 1 } : { createdAt: -1 })
    .limit(PER_CATEGORY + 1);
  // Services come best first here too, as on their own page.
  const isServices = key === 'services';
  let docs = isServices
    ? await findProviders({ q: wanted }, { limit: PER_CATEGORY + 1 })
    : await findDocs(kind, query);
  if (kind === 'promotion') docs = await withLiveTarget(docs);
  const cards = docs.slice(0, PER_CATEGORY).map((doc) => toCard(doc, config));
  return {
    category: key,
    kind,
    isNamed: words.every((word) => namesCategory(word, key)),
    wanted,
    items: isServices ? await withLikes(cards, viewer) : cards,
    hasMore: docs.length > PER_CATEGORY,
  };
}

/** Results by category: the ones the words name come first. */
export async function search(q, config, { isShown = () => true, now = new Date(), viewer } = {}) {
  const words = toWords(q);
  if (!words.length) return [];
  const groups = await Promise.all(
    CATEGORIES.filter(({ key }) => isShown(key)).map((category) =>
      searchCategory(category, words, config, { now, viewer }),
    ),
  );
  return groups.filter(({ items, isNamed }) => items.length || isNamed).sort((a, b) => b.isNamed - a.isNamed);
}
