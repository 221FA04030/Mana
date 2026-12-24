import * as english from './en/index.js';

/**
 * Every word of the interface, by key: `t('common.save')`, `t('common.saveName', { name })`.
 * The words are in en/ and te/, one file for each part of the app. How to add some: DESIGN.md, "Words".
 */

const STORE = 'mana.language';

/** `load` fetches a language's words the first time it is chosen; English is always here, to fall back on. */
export const LANGUAGES = {
  en: { name: 'English', locale: 'en-IN' },
  te: { name: 'తెలుగు', locale: 'te-IN', load: () => import('./te/index.js') },
};
const FALLBACK = 'en';

const messages = { en: { ...english } };
const listeners = new Set();
let language = FALLBACK;

export const getLanguage = () => language;
export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const find = (from, key) => {
  const dot = key.indexOf('.');
  return messages[from]?.[key.slice(0, dot)]?.[key.slice(dot + 1)];
};
/** Like JSX: null, false and true show nothing. */
const shown = (value) => (value == null || typeof value === 'boolean' ? '' : String(value));

/** The words for `key` in the chosen language, or in English when that language has none. */
export function t(key, values) {
  const text = find(language, key) ?? find(FALLBACK, key) ?? key;
  return values ? text.replace(/\{(\w+)\}/g, (_, name) => shown(values[name])) : text;
}

/**
 * What the server says, which is always English: the same in the chosen language where server.json has it. "This
 * {kind} is no longer here." there fits every kind, and "4 Seater · AC" is looked up part by part.
 */
export function fromServer(text) {
  const known = messages[language]?.server;
  if (!known || !text) return text;
  if (Object.hasOwn(known, text)) return known[text];
  if (text.includes(' · ')) return text.split(' · ').map(fromServer).join(' · ');
  for (const [english, words] of Object.entries(known)) {
    const name = /\{(\w+)\}/.exec(english);
    if (!name) continue;
    const [start, end] = english.split(name[0]);
    if (text.length > start.length + end.length && text.startsWith(start) && text.endsWith(end))
      return words.replace(name[0], fromServer(text.slice(start.length, text.length - end.length)));
  }
  return text;
}

/** Turns the keys inside `value`, a text or a nested list, into words. Anything without a dot stays as it is. */
export const say = (value) =>
  Array.isArray(value) ? value.map(say) : typeof value === 'string' && value.includes('.') ? t(value) : value;

/**
 * For constants outside components: { flat: 'options.flat' } as an object that reads its words when it is asked, so
 * that they follow the language. A list keeps its other parts: { live: ['common.live', 'green'] }.
 */
export const words = (keys) =>
  Object.defineProperties(
    {},
    Object.fromEntries(
      Object.entries(keys).map(([name, value]) => [
        name,
        { get: () => say(value), enumerable: true, configurable: true },
      ]),
    ),
  );

/** Merges objects whose words are getters. A spread would read them once and keep that language for good. */
export const withWords = (...parts) =>
  parts.reduce((all, part) => Object.defineProperties(all, Object.getOwnPropertyDescriptors(part)), {});

function show(chosen) {
  language = chosen;
  document.documentElement.lang = chosen;
  listeners.forEach((listener) => listener());
}

/** Shows the whole app in `chosen`, and remembers it on this device. */
export async function setLanguage(chosen) {
  const { load } = LANGUAGES[chosen];
  if (load && !messages[chosen]) messages[chosen] = { ...(await load()) };
  try {
    localStorage.setItem(STORE, chosen);
  } catch {
    // Storage is switched off in this browser: the choice lasts until the page closes.
  }
  show(chosen);
}

/** The language chosen on an earlier visit. */
export function savedLanguage() {
  try {
    const saved = localStorage.getItem(STORE);
    return Object.hasOwn(LANGUAGES, saved) ? saved : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

/** "1 review", "4 reviews". The two words are keys in counts.json; `shown` is the number as it should be read. */
export const counted = (count, one, many, shown = count) =>
  `${shown} ${t(`counts.${count === 1 ? one : many}`)}`;
