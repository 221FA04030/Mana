import { z } from 'zod';

/** Form fields several kinds of content share. */
export const requiredText = (max, message, min = 1) =>
  z.string(message).trim().min(min, message).max(max, `Use at most ${max} characters`);

/** An empty box counts as not given. */
export const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters`)
    .optional()
    .transform((value) => value || undefined);

/** Accepts the ways people write an Indian number and stores one form: +919876543210. */
const toIndian = (pattern, message) =>
  z
    .string(message)
    .transform((value) => value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''))
    .pipe(z.string().regex(pattern, message))
    .transform((digits) => `+91${digits}`);

export const mobile = toIndian(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number');
/** A shop may give a landline: area code and number are ten digits too. */
export const anyPhone = toIndian(/^[1-9]\d{9}$/, 'Enter a 10-digit phone number');
export const optionalPhone = z.preprocess((value) => (value === '' ? undefined : value), anyPhone.optional());

export const MAX_PRICE = 1_000_000_000;
export const photoList = (max) =>
  z.array(z.string().max(200)).max(max, `Use at most ${max} photos`).default([]);
export const locality = requiredText(60, 'Choose a locality');
export const localityFilter = z.string().trim().min(1).max(60).optional();
export const searchFilter = z.string().trim().max(80).optional();

/** People paste "forms.gle/abc"; only a real https page is stored, because the site links to it. */
export const webAddress = z
  .string()
  .trim()
  .max(500, 'That address is too long')
  .optional()
  .transform((value) =>
    value && !/^[a-z][a-z\d+.-]*:/i.test(value) ? `https://${value}` : value || undefined,
  )
  .refine((value) => {
    if (!value) return true;
    const url = URL.parse(value);
    return url?.protocol === 'https:' && url.hostname.includes('.') && !url.username;
  }, 'Enter a web address that starts with https://');
