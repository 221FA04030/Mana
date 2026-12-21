/** Dates and times for forms. People always mean Tenali's clock, wherever their phone thinks it is. */
const OFFSET = '+05:30';
const OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** An API time -> "2026-12-26T18:00", the value of a datetime-local box. */
export const toTimeBox = (iso) =>
  iso && new Date(new Date(iso).getTime() + OFFSET_MS).toISOString().slice(0, 16);
export const toDateBox = (iso) => toTimeBox(iso)?.slice(0, 10);
export const todayInTenali = () => toDateBox(new Date().toISOString());

/** The box's value -> a time the API understands; an empty box stays empty. */
export const fromTimeBox = (value) => value && `${value}:00${OFFSET}`;
