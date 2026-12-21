import { z } from 'zod';
import { objectId } from '../../middleware/validate.js';
import { pageField } from '../../utils/pages.js';
import { LISTING_TYPES } from './listing.model.js';

const MAX_PRICE = 1_000_000_000;
const CONDITIONS = ['new', 'like_new', 'good', 'fair'];
const HOUSE_KINDS = ['house', 'flat', 'room', 'hostel'];

const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .optional()
    .transform((value) => value || undefined);

/** Accepts the ways people write an Indian mobile number and stores one form: +919876543210. */
const phone = z
  .string('Enter your phone number')
  .transform((value) => value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number'))
  .transform((digits) => `+91${digits}`);

const common = {
  title: z.string('Give it a title').trim().min(3, 'Give it a title').max(100, 'Use at most 100 characters'),
  description: optionalText(2000),
  price: z
    .number('Enter a price')
    .int('Use whole rupees')
    .min(1, 'Enter a price')
    .max(MAX_PRICE, 'That price is too high'),
  locality: z.string('Choose a locality').trim().min(1, 'Choose a locality').max(60),
  address: optionalText(160),
  phone,
  photoIds: z.array(z.string().max(200)).max(8, 'Use at most 8 photos').default([]),
};
const available = z.boolean().default(true);

/** Strict, so a field that belongs to another type (or to nobody) is refused. */
export const listingBody = z.discriminatedUnion(
  'type',
  [
    z.strictObject({
      type: z.literal('product'),
      ...common,
      condition: z.enum(CONDITIONS, 'Choose the condition'),
    }),
    z.strictObject({ type: z.literal('bike'), ...common, available }),
    z.strictObject({
      type: z.literal('car'),
      ...common,
      available,
      seats: z
        .number('Enter the number of seats')
        .int()
        .min(2, 'At least 2 seats')
        .max(20, 'At most 20 seats'),
      ac: z.boolean().default(false),
      driver: z.enum(['self', 'with_driver', 'both'], 'Choose how it is driven'),
    }),
    z.strictObject({
      type: z.literal('house'),
      ...common,
      kind: z.enum(HOUSE_KINDS, 'Choose what it is'),
      bedrooms: z.number().int().min(0).max(20, 'At most 20 bedrooms').optional(),
      suits: z.enum(['family', 'bachelors', 'anyone'], 'Choose who it suits'),
    }),
  ],
  'Choose what you are listing',
);

const amount = z.coerce.number().int().min(0).max(MAX_PRICE).optional();
export const listQuery = z.object({
  ...pageField,
  type: z.enum(LISTING_TYPES).optional(),
  owner: objectId.optional(),
  q: z.string().trim().max(80).optional(),
  locality: z.string().trim().min(1).max(60).optional(),
  minPrice: amount,
  maxPrice: amount,
  condition: z.enum(CONDITIONS).optional(),
  kind: z.enum(HOUSE_KINDS).optional(),
  sort: z.enum(['newest', 'price_low', 'price_high']).default('newest'),
});

export const statusBody = z.strictObject({ status: z.enum(['active', 'closed']) });
