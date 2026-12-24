import { afterEach, describe, expect, it } from 'vitest';
import { formatDay, formatPrice } from '../lib/format.js';
import * as en from './en/index.js';
import { counted, fromServer, savedLanguage, setLanguage, t, withWords, words } from './t.js';
import * as teAll from './te/index.js';

const { server, ...te } = teAll; // the server's own English is the key there
const flat = (messages) =>
  Object.fromEntries(
    Object.entries(messages).flatMap(([part, list]) =>
      Object.entries(list).map(([name, text]) => [`${part}.${name}`, text]),
    ),
  );
const english = flat(en);
const telugu = flat(te);
const holes = (text) => [...new Set(text.match(/\{\w+\}/g))].sort();

const code = Object.entries(
  import.meta.glob('../**/*.{js,jsx}', { query: '?raw', import: 'default', eager: true }),
).filter(([path]) => !/\.test\.|\/test\//.test(path));

afterEach(() => setLanguage('en'));

describe('the words', () => {
  it('are all there in both languages', () => {
    expect(Object.keys(telugu).sort()).toEqual(Object.keys(english).sort());
    expect(Object.entries(telugu).filter(([, text]) => !text.trim())).toEqual([]);
  });

  it('leave the same gaps to fill in', () => {
    // Telugu has no "a" or "an".
    const own = (text) => holes(text).filter((hole) => hole !== '{article}');
    const different = Object.keys(english).filter(
      (key) => String(own(english[key])) !== String(own(telugu[key])),
    );
    expect(different).toEqual([]);
    expect(Object.entries(server).filter(([from, to]) => String(holes(from)) !== String(holes(to)))).toEqual(
      [],
    );
  });

  it('exist for every key the code asks for', () => {
    const asked = code.flatMap(([path, text]) =>
      [...text.matchAll(/\bt\(\s*'([^']+)'/g)].map(([, key]) => [key, path]),
    );
    expect(asked.length).toBeGreaterThan(1000);
    expect(asked.filter(([key]) => !(key in english))).toEqual([]);
  });
});

describe('the language', () => {
  it('changes every word, also in constants made earlier, and is remembered', async () => {
    const names = withWords(words({ a: 'settings.title' }), { b: 1 });
    expect(names.a).toBe('Settings');
    await setLanguage('te');
    expect(names.a).toBe(te.settings.title);
    expect(names.b).toBe(1);
    expect(document.documentElement.lang).toBe('te');
    expect(savedLanguage()).toBe('te');
  });

  it('falls back on English, then on the key', async () => {
    await setLanguage('te');
    expect(t('nothing.here')).toBe('nothing.here');
    expect(fromServer('Something nobody translated')).toBe('Something nobody translated');
  });

  it('puts what the server says in it, whole, with a number, or part by part', async () => {
    expect(fromServer('Use at most 60 characters')).toBe('Use at most 60 characters');
    await setLanguage('te');
    expect(fromServer('Enter your email')).toBe(server['Enter your email']);
    expect(fromServer('Use at most 60 characters')).toContain('60');
    expect(fromServer('Use at most 60 characters')).not.toContain('Use');
    expect(fromServer('2 BHK · Family')).toBe(`2 BHK · ${server.Family}`);
  });

  it('writes numbers and dates its own way', async () => {
    const day = '2026-12-26T12:00:00Z';
    expect(formatDay(day)).toBe('26 Dec 2026');
    expect(counted(1, 'review', 'reviews')).toBe('1 review');
    await setLanguage('te');
    expect(formatDay(day)).toMatch(/[\u0C00-\u0C7F]/);
    expect(counted(4, 'review', 'reviews')).toBe(`4 ${te.counts.reviews}`);
    expect(formatPrice(145000)).toBe('₹1,45,000');
  });
});
