import { z } from 'zod';
import { AppError } from '../../utils/AppError.js';
import { dayEnds, dayInTenali, dayStarts } from '../../utils/tenaliTime.js';

const DAY = 24 * 60 * 60 * 1000;
const DAYS = { today: 1, '7d': 7, '30d': 30, '90d': 90 };
const LONGEST = 366;

export const periodFields = {
  range: z.enum([...Object.keys(DAYS), 'custom']).default('30d'),
  from: z.iso.date('Choose the first day').optional(),
  to: z.iso.date('Choose the last day').optional(),
};

/** The days asked for, on Tenali's calendar, and the same number of days just before them. */
export function toPeriod({ range, from, to }, now = new Date()) {
  let first = from;
  let last = to;
  if (range !== 'custom') {
    last = dayInTenali(now);
    first = dayInTenali(new Date(now - (DAYS[range] - 1) * DAY));
  } else if (!first || !last || first > last) {
    throw AppError.invalid('Choose a first day and a last day after it.', [
      { field: 'from', message: 'Choose a first day and a last day after it' },
    ]);
  }
  const start = dayStarts(first);
  const end = dayEnds(last);
  const days = Math.round((end - start) / DAY);
  if (days > LONGEST) {
    const message = `Choose at most ${LONGEST} days`;
    throw AppError.invalid(message, [{ field: 'from', message }]);
  }
  const before = new Date(start - days * DAY);
  return {
    first,
    last,
    start,
    end,
    days,
    before,
    firstBefore: dayInTenali(before),
    lastBefore: dayInTenali(new Date(start - DAY / 2)),
    /** Every day in it: ["2026-12-01", ...]. */
    labels: Array.from({ length: days }, (_, i) =>
      dayInTenali(new Date(start.getTime() + i * DAY + DAY / 2)),
    ),
  };
}
