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
  webAddress,
} from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { EVENT_CATEGORIES } from './event.model.js';

const DAY = 24 * 60 * 60 * 1000;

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
    organizer: optionalText(80),
    category: z.enum(EVENT_CATEGORIES, 'Choose what kind it is').optional(),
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
  category: z.enum(EVENT_CATEGORIES).optional(),
});
