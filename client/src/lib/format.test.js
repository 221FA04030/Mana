import { describe, expect, it } from 'vitest';
import { formatDates, formatEventTime, formatPrice, joinParts, timeAgo } from './format.js';

describe('format', () => {
  it('groups rupees the Indian way', () => expect(formatPrice(145000)).toBe('₹1,45,000'));
  it("shows events in Tenali's time zone", () =>
    expect(formatEventTime('2026-12-26T12:30:00Z')).toBe('Dec 26 · 6:00 PM'));
  it.each([
    ['2027-01-10T04:30:00Z', '2027-01-14T15:30:00Z', 'Jan 10 – Jan 14'],
    ['2027-01-10T04:30:00Z', '2027-01-10T15:30:00Z', 'Jan 10'],
    ['2027-01-10T19:00:00Z', undefined, 'Jan 11'],
  ])('%s to %s is %s', (from, to, words) => expect(formatDates(from, to)).toBe(words));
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
