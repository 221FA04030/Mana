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
import { FURNISHING, LISTING_TYPES, PRODUCT_CATEGORIES } from './listing.model.js';
import { BIKE_BRANDS, BIKE_KINDS, CAR_BRANDS, CAR_KINDS, FUELS, GEARBOXES, PRICE_FOR } from './rentals.js';

const CONDITIONS = ['new', 'like_new', 'good', 'fair'];
const HOUSE_KINDS = ['house', 'flat', 'room', 'hostel'];

const price = z
  .number('Enter a price')
  .int('Use whole rupees')
  .min(1, 'Enter a price')
  .max(MAX_PRICE, 'That price is too high');

const common = {
  title: requiredText(100, 'Give it a title', 3),
  description: optionalText(2000),
  price,
  locality,
  address: optionalText(160),
  phone: mobile,
  photoIds: photoList(8),
};
const rental = (brands, kinds) => ({
  available: z.boolean().default(true),
  brand: z.enum(brands, 'Choose the brand').optional(),
  kind: z.enum(kinds, 'Choose the type').optional(),
  pricePerHour: price.optional(),
  pricePerWeek: price.optional(),
  pricePerMonth: price.optional(),
  terms: optionalText(500),
});

/** Strict, so a field that belongs to another type (or to nobody) is refused. */
export const listingBody = z.discriminatedUnion(
  'type',
  [
    z.strictObject({
      type: z.literal('product'),
      ...common,
      condition: z.enum(CONDITIONS, 'Choose the condition'),
      category: z.enum(PRODUCT_CATEGORIES, 'Choose a category').optional(),
    }),
    z.strictObject({ type: z.literal('bike'), ...common, ...rental(BIKE_BRANDS, BIKE_KINDS) }),
    z.strictObject({
      type: z.literal('car'),
      ...common,
      ...rental(CAR_BRANDS, CAR_KINDS),
      seats: z
        .number('Enter the number of seats')
        .int()
        .min(2, 'At least 2 seats')
        .max(20, 'At most 20 seats'),
      ac: z.boolean().default(false),
      fuel: z.enum(FUELS, 'Choose the fuel').optional(),
      gearbox: z.enum(GEARBOXES, 'Choose the gearbox').optional(),
      driver: z.enum(['self', 'with_driver', 'both'], 'Choose how it is driven'),
    }),
    z.strictObject({
      type: z.literal('house'),
      ...common,
      kind: z.enum(HOUSE_KINDS, 'Choose what it is'),
      bedrooms: z.number().int().min(0).max(20, 'At most 20 bedrooms').optional(),
      furnishing: z.enum(FURNISHING, 'Choose how it is furnished').optional(),
      suits: z.enum(['family', 'bachelors', 'anyone'], 'Choose who it suits'),
    }),
  ],
  'Choose what you are listing',
);

const amount = z.coerce.number().int().min(0).max(MAX_PRICE).optional();
export const listQuery = z.object({
  ...pageField,
  type: z.enum(LISTING_TYPES).optional(),
  /** Bikes and cars together. */
  group: z.literal('rental').optional(),
  owner: objectId.optional(),
  q: searchFilter,
  locality: localityFilter,
  minPrice: amount,
  maxPrice: amount,
  condition: z.enum(CONDITIONS).optional(),
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  furnishing: z.enum(FURNISHING).optional(),
  /** Homes for these people, and those for anyone. */
  suits: z.enum(['family', 'bachelors']).optional(),
  fuel: z.enum(FUELS).optional(),
  gearbox: z.enum(GEARBOXES).optional(),
  minBedrooms: z.coerce.number().int().min(1).max(20).optional(),
  kind: z.enum([...HOUSE_KINDS, ...BIKE_KINDS, ...CAR_KINDS]).optional(),
  brand: z.enum([...new Set([...BIKE_BRANDS, ...CAR_BRANDS])]).optional(),
  available: z.literal('true').optional(),
  minSeats: z.coerce.number().int().min(2).max(20).optional(),
  /** Prices and their order then mean this length of rental, and rentals without such a price are left out. */
  duration: z.enum(Object.keys(PRICE_FOR)).default('day'),
  sort: z.enum(['newest', 'price_low', 'price_high']).default('newest'),
});

export const statusBody = z.strictObject({ status: z.enum(['active', 'closed']) });
