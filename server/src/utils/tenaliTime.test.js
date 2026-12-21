import { expect, it } from 'vitest';
import { dayEnds, dayStarts, endOfDayInTenali } from './tenaliTime.js';

it('uses the day in Tenali, not in the server’s time zone', () => {
  // 20:00 in London on the 25th is already the 26th in Tenali.
  const now = new Date('2026-12-25T20:00:00Z');
  expect(endOfDayInTenali(now).toISOString()).toBe('2026-12-26T18:29:59.999Z');
  expect(endOfDayInTenali(now, 6).toISOString()).toBe('2027-01-01T18:29:59.999Z');
  expect(dayStarts('2026-12-26').toISOString()).toBe('2026-12-25T18:30:00.000Z');
  expect(dayEnds('2026-12-26').toISOString()).toBe('2026-12-26T18:29:59.999Z');
});
