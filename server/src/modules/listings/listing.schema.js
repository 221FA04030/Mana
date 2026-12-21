import { z } from 'zod';
import { objectId } from '../../middleware/validate.js';
import {
  locality,
  localityFilter,
  MAX_PRICE,
  mobile,
  optionalText,
  photoList,
  requiredText,
  searchFilter,
} from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { LISTING_TYPES } from './listing.model.js';

const CONDITIONS = ['new', 'like_new', 'good', 'fair'];
const HOUSE_KINDS = ['house', 'flat', 'room', 'hostel'];

const common = {
  title: requiredText(100, 'Give it a title', 3),
  description: optionalText(2000),
  price: z
    .number('Enter a price')
    .int('Use whole rupees')
    .min(1, 'Enter a price')
    .max(MAX_PRICE, 'That price is too high'),
  locality,
  address: optionalText(160),
  phone: mobile,
  photoIds: photoList(8),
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
  q: searchFilter,
  locality: localityFilter,
  minPrice: amount,
  maxPrice: amount,
  condition: z.enum(CONDITIONS).optional(),
  kind: z.enum(HOUSE_KINDS).optional(),
  sort: z.enum(['newest', 'price_low', 'price_high']).default('newest'),
});

export const statusBody = z.strictObject({ status: z.enum(['active', 'closed']) });
