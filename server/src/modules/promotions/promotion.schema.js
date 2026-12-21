import { z } from 'zod';
import { objectId } from '../../middleware/validate.js';
import { optionalText, photoList, requiredText, searchFilter } from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { dayEnds, dayStarts } from '../../utils/tenaliTime.js';
import { PLACEMENTS, TARGET_TYPES, TONES } from './promotion.model.js';

const DAY = 24 * 60 * 60 * 1000;
const LONGEST = 90;

const common = {
  title: requiredText(80, 'Give it a title', 3),
  subtitle: requiredText(140, 'Say what people get', 3),
  /** What it opens: one of the person's own approved places or events. */
  targetType: z.enum(TARGET_TYPES, 'Choose what it is for'),
  targetId: objectId,
  photoIds: photoList(1),
  startsAt: z.iso.date('Choose the first day').transform(dayStarts),
  endsAt: z.iso.date('Choose the last day').transform(dayEnds),
};
const placement = (name, fields) => z.strictObject({ placement: z.literal(name), ...common, ...fields });

export const promotionBody = z
  .discriminatedUnion(
    'placement',
    [
      placement('offer', { code: optionalText(20) }),
      placement('banner', { tone: z.enum(TONES).default('mint') }),
    ],
    'Choose where it shows',
  )
  .superRefine(({ startsAt, endsAt }, ctx) => {
    const problem = (message) => ctx.addIssue({ code: 'custom', path: ['endsAt'], message });
    if (endsAt <= startsAt) problem('The last day must not be before the first');
    else if (endsAt <= new Date()) problem('This day has already passed');
    else if (endsAt - startsAt > LONGEST * DAY) problem(`It can run for at most ${LONGEST} days`);
  });

export const listQuery = z.object({
  ...pageField,
  q: searchFilter,
  placement: z.enum(PLACEMENTS).default('offer'),
});
