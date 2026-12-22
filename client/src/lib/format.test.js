import { describe, expect, it } from 'vitest';
import { formatEventTime, formatPrice, formatToday, greeting, joinParts, timeAgo } from './format.js';

describe('format', () => {
  it('groups rupees the Indian way', () => expect(formatPrice(145000)).toBe('₹1,45,000'));
  it("shows events in Tenali's time zone", () =>
    expect(formatEventTime('2026-12-26T12:30:00Z')).toBe('Dec 26 · 6:00 PM'));
  it.each([
    ['2026-12-21T22:29:00Z', 'Good evening', 'Tuesday, 22 December'],
    ['2026-12-21T22:30:00Z', 'Good morning', 'Tuesday, 22 December'],
    ['2026-12-22T06:30:00Z', 'Good afternoon', 'Tuesday, 22 December'],
    ['2026-12-22T11:30:00Z', 'Good evening', 'Tuesday, 22 December'],
    ['2026-12-22T18:30:00Z', 'Good evening', 'Wednesday, 23 December'],
  ])('at %s it is %s in Tenali, on %s', (iso, hello, day) => {
    expect([greeting(new Date(iso)), formatToday(new Date(iso))]).toEqual([hello, day]);
  });
  it('skips missing parts', () =>
    expect(joinParts('Morrispet', undefined, '', '★ 4.9')).toBe('Morrispet · ★ 4.9'));
  it.each([
    [0, 'Just now'],
    [20, '20m ago'],
    [60, '1h ago'],
    [1440, '1d ago'],
  ])('%i minutes -> %s', (minutes, text) => {
    const now = Date.UTC(2026, 11, 21);
    expect(timeAgo(new Date(now - minutes * 60_000).toISOString(), now)).toBe(text);
  });
});
