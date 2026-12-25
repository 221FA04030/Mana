import { z } from 'zod';
import {
  locality,
  localityFilter,
  MAX_PRICE,
  mobile,
  optionalPhone,
  optionalText,
  photoList,
  requiredText,
  searchFilter,
  webAddress,
} from '../../utils/inputs.js';
import { pageField } from '../../utils/pages.js';
import { dayEnds } from '../../utils/tenaliTime.js';
import {
  APPLY_BY,
  CLOSED_AS,
  EMPLOYMENT_TYPES,
  EXPERIENCE,
  JOB_CATEGORIES,
  MONTHS_PAY,
} from './job.model.js';

const pay = z
  .number('Enter the salary as a number')
  .int('Use whole rupees')
  .min(1, 'Enter the salary as a number')
  .max(MAX_PRICE, 'That salary is too high')
  .optional();
const email = z.string('Enter an email').trim().toLowerCase().max(254).pipe(z.email('Enter a valid email'));
const optionalEmail = z.preprocess((value) => (value === '' ? undefined : value), email.optional());

/** Strict, so nobody can send their own status or owner. */
export const jobBody = z
  .strictObject({
    title: requiredText(100, 'Enter the job title', 2),
    company: requiredText(100, 'Enter the company name', 2),
    category: z.enum(JOB_CATEGORIES, 'Choose a category'),
    description: requiredText(3000, 'Describe the job', 10),
    responsibilities: optionalText(2000),
    qualifications: optionalText(2000),
    experience: z.enum(EXPERIENCE, 'Choose the experience needed'),
    employmentType: z.enum(EMPLOYMENT_TYPES, 'Choose the employment type'),
    salaryFrom: pay,
    salaryTo: pay,
    salaryPer: z.enum(Object.keys(MONTHS_PAY)).default('month'),
    workingHours: optionalText(120),
    locality,
    address: optionalText(160),
    phone: optionalPhone,
    email: optionalEmail,
    applyBy: z.enum(APPLY_BY, 'Choose how people apply'),
    applyUrl: webAddress,
    deadline: z.preprocess(
      (value) => value || undefined,
      z.iso.date('Choose a day').transform(dayEnds).optional(),
    ),
    photoIds: photoList(1),
  })
  .superRefine((input, ctx) => {
    const problem = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message });
    const { salaryFrom, salaryTo } = input;
    if (salaryTo !== undefined && (salaryFrom === undefined || salaryTo < salaryFrom))
      problem('salaryTo', 'Must not be lower than the starting salary');
    if (input.deadline <= new Date()) problem('deadline', 'This day has already passed');
    if (input.applyBy === 'link' && !input.applyUrl) problem('applyUrl', 'Enter the page where people apply');
    if (!input.phone && !input.email) problem('phone', 'Enter a phone number or an email');
  })
  .transform(({ salaryPer, applyUrl, ...input }) => {
    const most = input.salaryTo ?? input.salaryFrom;
    return {
      ...input,
      applyUrl: input.applyBy === 'link' ? applyUrl : undefined,
      salaryPer: most && salaryPer,
      salaryMonthly: most && Math.round(most * MONTHS_PAY[salaryPer]),
    };
  });

export const listQuery = z.object({
  ...pageField,
  q: searchFilter,
  category: z.enum(JOB_CATEGORIES).optional(),
  locality: localityFilter,
  employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
  experience: z.enum(EXPERIENCE).optional(),
  /** Pays at least this much in a month. */
  minSalary: z.coerce.number().int().min(0).max(MAX_PRICE).optional(),
  sort: z.enum(['newest', 'salary']).default('newest'),
});

export const stateBody = z.strictObject({ state: z.enum(['open', ...CLOSED_AS]) });

export const applicationBody = z.strictObject({
  name: requiredText(60, 'Enter your name', 2),
  email,
  phone: mobile,
  message: optionalText(1000),
  resumeUrl: webAddress,
});
