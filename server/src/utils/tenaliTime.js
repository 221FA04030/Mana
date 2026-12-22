const DAY = 24 * 60 * 60 * 1000;
const dateInTenali = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }); // 2026-12-26

/** The last moment of a day in Tenali: today, or some days ahead. India has no clock changes. */
export const endOfDayInTenali = (now, daysAhead = 0) =>
  new Date(`${dateInTenali.format(new Date(now.getTime() + daysAhead * DAY))}T23:59:59.999+05:30`);

/** "2026-12-26" -> that day's first or last moment in Tenali. */
export const dayStarts = (date) => new Date(`${date}T00:00:00.000+05:30`);
export const dayEnds = (date) => new Date(`${date}T23:59:59.999+05:30`);
/** The day it is in Tenali: "2026-12-26". */
export const dayInTenali = (date) => dateInTenali.format(date);
