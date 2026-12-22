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
    place('service', { address: optionalText(160), phone: anyPhone }), // someone to call, often without a shop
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
  sort: z.enum(['newest', 'rating', 'price_low', 'price_high']).default('newest'),
});
export const categoriesQuery = z.object({ type: z.enum(PLACE_TYPES) });
