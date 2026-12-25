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
import { FOOD_CATEGORIES, MOST_ITEMS } from './streetFood.model.js';

const price = z
  .number('Enter the price as a number')
  .int('Use whole rupees')
  .min(1, 'Enter a price')
  .max(MAX_PRICE, 'That price is too high')
  .optional();

/** Strict, so nobody can send their own rating, status or owner. */
export const stallBody = z
  .strictObject({
    name: requiredText(100, 'Enter the stall name', 2),
    vendorName: optionalText(60),
    category: z.enum(FOOD_CATEGORIES, 'Choose a category'),
    description: optionalText(2000),
    items: z
      .array(z.strictObject({ name: requiredText(80, 'Enter the food item'), price }))
      .max(MOST_ITEMS, `Use at most ${MOST_ITEMS} food items`)
      .default([]),
    priceFrom: price,
    priceTo: price,
    locality,
    address: requiredText(160, 'Enter the address', 3),
    phone: optionalPhone,
    hours: optionalText(120),
    photoIds: photoList(8),
  })
  .transform((input) => {
    const prices = input.items.map((item) => item.price).filter(Boolean);
    if (!prices.length) return input;
    return { ...input, priceFrom: Math.min(...prices), priceTo: Math.max(...prices) };
  })
  .refine(
    ({ priceFrom, priceTo }) => priceTo === undefined || (priceFrom !== undefined && priceTo >= priceFrom),
    { path: ['priceTo'], message: 'Must not be lower than the starting price' },
  );

export const listQuery = z.object({
  ...pageField,
  q: searchFilter,
  category: z.enum(FOOD_CATEGORIES).optional(),
  locality: localityFilter,
  maxPrice: z.coerce.number().int().min(0).max(MAX_PRICE).optional(),
  sort: z.enum(['newest', 'price_low', 'price_high']).default('newest'),
});
