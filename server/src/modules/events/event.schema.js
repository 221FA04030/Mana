import { z } from 'zod';
import {
  locality,
  localityFilter,
  MAX_PRICE,
  optionalPhone,
  optionalText,
  photoList,
  requiredText,
  searchFilter,
} from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';

const DAY = 24 * 60 * 60 * 1000;

/** People paste "forms.gle/abc"; only a real https page is stored, because the site links to it. */
const webAddress = z
  .string()
  .trim()
  .max(500, 'That address is too long')
  .optional()
  .transform((value) =>
    value && !/^[a-z][a-z\d+.-]*:/i.test(value) ? `https://${value}` : value || undefined,
  )
  .refine((value) => {
    if (!value) return true;
    const url = URL.parse(value);
    return url?.protocol === 'https:' && url.hostname.includes('.') && !url.username;
  }, 'Enter a web address that starts with https://');

const moment = (message) =>
  z.iso.datetime({ offset: true, error: message }).transform((value) => new Date(value));

export const eventBody = z
  .strictObject({
    name: requiredText(100, 'Enter the name', 3),
    description: optionalText(2000),
    startsAt: moment('Choose when it starts'),
    endsAt: moment('Choose when it ends'),
    venue: requiredText(120, 'Enter the venue', 2),
    locality,
    price: z.number().int('Use whole rupees').min(0).max(MAX_PRICE, 'That price is too high').optional(),
    registrationUrl: webAddress,
    phone: optionalPhone,
    photoIds: photoList(8),
  })
  .superRefine(({ startsAt, endsAt }, ctx) => {
    const problem = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    if (endsAt <= startsAt) problem('endsAt', 'It must end after it starts');
    else if (endsAt <= new Date()) problem('endsAt', 'This time has already passed');
    else if (endsAt - startsAt > 60 * DAY) problem('endsAt', 'An event can last at most 60 days');
    if (startsAt - Date.now() > 366 * DAY) problem('startsAt', 'Choose a date within a year');
  });

export const listQuery = z.object({
  ...pageField,
  q: searchFilter,
  locality: localityFilter,
  when: z.enum(['today', 'week', 'month']).optional(),
  price: z.enum(['free']).optional(),
});
