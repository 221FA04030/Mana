import { MODULES } from '../../config/modules.js';

/** Words that say nothing about what is wanted: "best street food in Tenali" means "street food". */
const FILLER = new Set(
  'a an the in at of for to and or me my near nearby best good upcoming tenali'.split(' '),
);

const normalise = (text) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ');

/** "Rentals" and "rental", "bikes" and "bike" should meet. */
const stem = (word) => (word.length > 3 ? word.replace(/ies$/, 'y').replace(/([^s])s$/, '$1') : word);

const split = (text) => normalise(text).split(/\s+/).filter(Boolean);
export const toWords = (query) =>
  split(query)
    .filter((word) => !FILLER.has(word))
    .map(stem);

const matches = (text, words) => {
  const have = split(text).map(stem);
  return words.every((word) => have.some((h) => h.startsWith(word)));
};

const byKey = Object.fromEntries(MODULES.map((m) => [m.key, m]));

/** For each Home list: the module an item belongs to, its name, and its details. */
const LISTS = {
  community: (i) => ['community', i.text, i.author.name, i.locality],
  marketplace: (i) => ['marketplace', i.title, i.locality],
  rides: (i) => [i.type === 'car' ? 'cars' : 'bikes', i.name, i.note],
  homes: (i) => ['houses', i.title, i.address],
  food: (i) => [i.type === 'street-food' ? 'streetfood' : 'restaurants', i.name, i.detail],
  stays: (i) => ['hotels', i.name, i.address],
  events: (i) => ['events', i.name, i.venue],
  services: (i) => ['services', i.name, i.trade, i.locality],
  businesses: (i) => ['businesses', i.name, i.category, i.address],
  offers: (i) => ['offers', i.title, i.subtitle],
};

/** Where each list's items open. */
const ITEM_PAGES = {
  community: '/posts/',
  marketplace: '/listings/',
  rides: '/listings/',
  homes: '/listings/',
  food: '/places/',
  stays: '/places/',
  services: '/places/',
  businesses: '/places/',
  events: '/events/',
  offers: '/offers/',
};

const toEntries = (home) =>
  Object.entries(LISTS).flatMap(([list, describe]) =>
    home[list].map((item) => {
      const [key, title, ...details] = describe(item);
      const to = ITEM_PAGES[list] + item.id;
      return { id: item.id, to, module: byKey[key], title, detail: details.filter(Boolean).join(' · ') };
    }),
  );

const categoryText = (module) => `${module.label} ${module.keywords}`;

/** Items and categories whose name, details or category contain every meaningful word. */
export function searchHome(home, query) {
  const words = toWords(query);
  if (!words.length) return { items: [], modules: [] };
  return {
    modules: MODULES.filter((m) => matches(categoryText(m), words)),
    items: toEntries(home).filter((e) => matches(`${e.title} ${e.detail} ${categoryText(e.module)}`, words)),
  };
}
