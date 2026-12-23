import { z } from 'zod';
import {
  anyPhone,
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
import { PROVIDER_SORTS } from '../providers/ranking.js';
import { AMENITIES, PLACE_TYPES } from './place.model.js';

const common = {
  name: requiredText(100, 'Enter the name', 2),
  category: requiredText(60, 'Say what kind it is', 2),
  description: optionalText(2000),
  locality,
  hours: optionalText(120),
  photoIds: photoList(8),
};
const address = requiredText(160, 'Enter the address', 3);
const rate = z
  .number()
  .int('Use whole rupees')
  .min(1, 'Enter a price')
  .max(MAX_PRICE, 'That price is too high')
  .optional();

/** Strict, so nobody can send their own rating, status or owner. */
const place = (type, fields) => z.strictObject({ type: z.literal(type), ...common, ...fields });

const food = {
  address,
  phone: optionalPhone,
  knownFor: optionalText(80),
  priceFrom: rate,
  priceTo: rate,
  menu: optionalText(1500),
};
const inOrder = [
  ({ priceFrom, priceTo }) => priceTo === undefined || (priceFrom !== undefined && priceTo >= priceFrom),
  { path: ['priceTo'], message: 'Must not be lower than the starting price' },
];
const experienceYears = z
  .number('Enter the years as a number')
  .int('Use whole years')
  .min(0, 'Enter the years as a number')
  .max(70, 'That is too many years')
  .optional();
const amenities = z
  .array(z.enum(AMENITIES))
  .transform((all) => [...new Set(all)])
  .optional();

export const placeBody = z.discriminatedUnion(
  'type',
  [
    place('street-food', food).refine(...inOrder),
    place('restaurant', food).refine(...inOrder),
    place('hotel', { address, phone: optionalPhone, priceFrom: rate, priceTo: rate, amenities }).refine(
      ...inOrder,
    ),
    // Someone to call, often without a shop.
    place('service', { address: optionalText(160), phone: anyPhone, experienceYears }),
    place('business', { address, phone: optionalPhone }),
  ],
  'Choose what you are adding',
);

const amount = z.coerce.number().int().min(0).max(MAX_PRICE).optional();
export const listQuery = z.object({
  ...pageField,
  type: z.enum(PLACE_TYPES).optional(),
  q: searchFilter,
  locality: localityFilter,
  category: z.string().trim().min(1).max(60).optional(),
  amenity: z.enum(AMENITIES).optional(),
  minPrice: amount,
  maxPrice: amount,
  /** Services only: at least this average, and those with few reviews so far. */
  minRating: z.coerce.number().min(1).max(5).optional(),
  newOnly: z.literal('true').optional(),
  /** Without one, services come in the recommended order and everything else newest first. */
  sort: z.enum([...new Set(['newest', 'rating', 'price_low', 'price_high', ...PROVIDER_SORTS])]).optional(),
});
export const categoriesQuery = z.object({ type: z.enum(PLACE_TYPES) });
