import { z } from 'zod';
import { objectId } from '../../middleware/validate.js';
import {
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
import { dayEnds, dayStarts } from '../../utils/tenaliTime.js';
import { PLACEMENTS, TARGET_TYPES, TONES } from './promotion.model.js';

const DAY = 24 * 60 * 60 * 1000;
const LONGEST = 90;

const common = {
  title: requiredText(80, 'Give it a title', 3),
  subtitle: requiredText(140, 'Say what people get', 3),
  description: optionalText(2000),
  businessName: optionalText(80),
  phone: optionalPhone,
  /** One of the person's own approved places or events, when it is for one. */
  targetType: z.enum(TARGET_TYPES, 'Choose what it is for').optional(),
  targetId: objectId.optional(),
  photoIds: photoList(1),
  startsAt: z.iso.date('Choose the first day').transform(dayStarts),
  endsAt: z.iso.date('Choose the last day').transform(dayEnds),
};
const price = z.number().int('Use whole rupees').min(0).max(MAX_PRICE, 'That price is too high').optional();
const placement = (name, fields) => z.strictObject({ placement: z.literal(name), ...common, ...fields });

export const promotionBody = z
  .discriminatedUnion(
    'placement',
    [
      placement('offer', {
        code: optionalText(20),
        originalPrice: price,
        offerPrice: price,
        discountPercent: z.number().int('Use a whole number').min(1).max(100, 'At most 100').optional(),
        locality: localityFilter,
        address: optionalText(120),
      }),
      placement('banner', {
        tone: z.enum(TONES).default('mint'),
        link: webAddress,
        ctaText: optionalText(24),
      }),
    ],
    'Choose where it shows',
  )
  .superRefine((input, ctx) => {
    const problem = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    const { startsAt, endsAt, originalPrice, offerPrice } = input;
    if (endsAt <= startsAt) problem('endsAt', 'The last day must not be before the first');
    else if (endsAt <= new Date()) problem('endsAt', 'This day has already passed');
    else if (endsAt - startsAt > LONGEST * DAY) problem('endsAt', `It can run for at most ${LONGEST} days`);

    if (originalPrice !== undefined && offerPrice >= originalPrice)
      problem('offerPrice', 'It must be lower than the original price');
    if (Boolean(input.targetId) !== Boolean(input.targetType)) problem('targetId', 'Choose what it is for');
    // A place or event already says who, where and how to get in touch.
    if (input.targetId) return;
    const isOffer = input.placement === 'offer';
    if (!input.businessName) problem('businessName', 'Enter the business name');
    if (isOffer && !input.locality) problem('locality', 'Choose a locality');
    if (!input.phone && !input.link)
      problem(
        isOffer ? 'phone' : 'link',
        isOffer ? 'Enter a phone number' : 'Enter a web address or a phone number',
      );
  })
  .transform((input) =>
    input.originalPrice && input.offerPrice !== undefined
      ? {
          ...input,
          discountPercent: Math.max(1, Math.round((1 - input.offerPrice / input.originalPrice) * 100)),
        }
      : input,
  );

export const listQuery = z.object({
  ...pageField,
  q: searchFilter,
  placement: z.enum(PLACEMENTS).default('offer'),
});
