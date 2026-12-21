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
import { PLACE_TYPES } from './place.model.js';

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

export const placeBody = z.discriminatedUnion(
  'type',
  [
    place('street-food', { address, phone: optionalPhone, knownFor: optionalText(80) }),
    place('restaurant', { address, phone: optionalPhone, knownFor: optionalText(80) }),
    place('hotel', { address, phone: optionalPhone, priceFrom: rate, priceTo: rate }).refine(
      ({ priceFrom, priceTo }) => priceTo === undefined || (priceFrom !== undefined && priceTo >= priceFrom),
      { path: ['priceTo'], message: 'Must not be lower than the starting price' },
    ),
    place('service', { address: optionalText(160), phone: anyPhone }), // someone to call, often without a shop
    place('business', { address, phone: optionalPhone }),
  ],
  'Choose what you are adding',
);

export const listQuery = z.object({
  ...pageField,
  type: z.enum(PLACE_TYPES).optional(),
  q: searchFilter,
  locality: localityFilter,
});
