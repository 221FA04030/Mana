import { LISTING_TYPES } from '../../config/listingTypes.js';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { TOPICS } from '../../config/topics.js';
import { fromTimeBox, toDateBox, toTimeBox } from '../../lib/tenaliTime.js';

/**
 * The boxes for editing any module's content. `kind` says how the box is read: text, number, boolean, time or
 * day. An empty optional box is left out. The API checks everything with the members' own rules.
 */
const TITLE = { name: 'title', label: 'Title', maxLength: 100 };
const NAME = { name: 'name', label: 'Name', maxLength: 100 };
const LOCALITY = { name: 'locality', label: 'Locality', isLocality: true };
const ADDRESS = { name: 'address', label: 'Address (optional)', maxLength: 160 };
const ABOUT = { name: 'description', label: 'Description (optional)', maxLength: 2000, isLong: true };
const PHONE = { name: 'phone', label: 'Phone number', type: 'tel', maxLength: 20 };

const listing = (type) => [
  TITLE,
  { name: 'price', label: LISTING_TYPES[type].priceLabel, kind: 'number' },
  ...LISTING_TYPES[type].fields,
  LOCALITY,
  ADDRESS,
  PHONE,
  ABOUT,
];
const place = (type) => [
  NAME,
  { name: 'category', label: 'Kind', maxLength: 60, hint: PLACE_TYPES[type].categoryHint },
  LOCALITY,
  ...PLACE_TYPES[type].fields.map((field) =>
    field.type === 'number' ? { ...field, kind: 'number' } : field,
  ),
  { name: 'hours', label: 'Opening hours (optional)', maxLength: 120 },
  ABOUT,
];

export const FORMS = {
  community: {
    purpose: 'post',
    max: 4,
    fields: [
      { name: 'text', label: 'Text', maxLength: 1000, isLong: true },
      { ...LOCALITY, label: 'Locality (optional)' },
      { name: 'topic', label: 'Topic (optional)', options: { '': 'None', ...TOPICS }, initial: '' },
    ],
  },
  marketplace: { purpose: 'listing', max: 8, fields: listing('product') },
  bikes: { purpose: 'listing', max: 8, fields: listing('bike') },
  cars: { purpose: 'listing', max: 8, fields: listing('car') },
  houses: { purpose: 'listing', max: 8, fields: listing('house') },
  restaurants: { purpose: 'place', max: 8, fields: place('restaurant') },
  streetfood: { purpose: 'place', max: 8, fields: place('street-food') },
  hotels: { purpose: 'place', max: 8, fields: place('hotel') },
  services: { purpose: 'place', max: 8, fields: place('service') },
  businesses: { purpose: 'place', max: 8, fields: place('business') },
  events: {
    purpose: 'event',
    max: 8,
    fields: [
      NAME,
      {
        name: 'category',
        label: 'Kind of event (optional)',
        options: { '': 'None', ...EVENT_CATEGORIES },
        initial: '',
      },
      { name: 'startsAt', label: 'Starts', kind: 'time' },
      { name: 'endsAt', label: 'Ends', kind: 'time' },
      { name: 'venue', label: 'Venue', maxLength: 120 },
      LOCALITY,
      { name: 'organizer', label: 'Organizer (optional)', maxLength: 80 },
      { name: 'price', label: 'Entry fee (₹, optional)', kind: 'number', hint: '0 means free' },
      { name: 'registrationUrl', label: 'Registration page (optional)', type: 'url', maxLength: 500 },
      { ...PHONE, label: 'Phone number (optional)' },
      ABOUT,
    ],
  },
  offers: {
    purpose: 'promotion',
    max: 1,
    fields: [
      {
        name: 'placement',
        label: 'Type',
        options: { offer: 'Offer', banner: 'Advertisement' },
        initial: 'offer',
      },
      { ...TITLE, maxLength: 80 },
      { name: 'subtitle', label: 'Short description', maxLength: 140 },
      { ...ABOUT, label: 'More details (optional)' },
      {
        name: 'businessName',
        label: 'Business or advertiser name (optional)',
        maxLength: 80,
        hint: 'Needed when it is for nothing above',
      },
      { name: 'originalPrice', label: 'Original price (₹, optional)', kind: 'number', onlyFor: 'offer' },
      { name: 'offerPrice', label: 'Price now (₹, optional)', kind: 'number', onlyFor: 'offer' },
      {
        name: 'discountPercent',
        label: 'Discount (%, optional)',
        kind: 'number',
        onlyFor: 'offer',
        hint: 'Worked out when both prices are given',
      },
      { ...LOCALITY, label: 'Locality (optional)', onlyFor: 'offer' },
      { ...ADDRESS, maxLength: 120, onlyFor: 'offer' },
      { name: 'link', label: 'Web address (optional)', type: 'url', maxLength: 500, onlyFor: 'banner' },
      { name: 'ctaText', label: 'Button text (optional)', maxLength: 24, onlyFor: 'banner' },
      { ...PHONE, label: 'Phone number (optional)' },
      { name: 'code', label: 'Code (optional)', maxLength: 20, onlyFor: 'offer' },
      {
        name: 'tone',
        label: 'Colour',
        options: { mint: 'Green', blue: 'Blue', coral: 'Pink', amber: 'Yellow' },
        initial: 'mint',
        onlyFor: 'banner',
      },
      { name: 'startsAt', label: 'First day', kind: 'day' },
      { name: 'endsAt', label: 'Last day', kind: 'day', hint: 'Up to 90 days' },
    ],
  },
};

const READ = {
  text: (value) => value.trim() || undefined,
  number: (value) => (value === '' ? undefined : Number(value)),
  boolean: (value) => value === 'true',
  time: (value) => fromTimeBox(value) || undefined,
  day: (value) => value || undefined,
};
const BOX = { time: ['datetime-local', toTimeBox], day: ['date', toDateBox], number: ['number'] };

/** The box's own type and its first value. */
export const boxFor = ({ kind = 'text', type, initial }, value) => {
  const [boxType = type, show = (stored) => stored] = BOX[kind] ?? [];
  return { type: boxType, value: value === null || value === undefined ? initial : show(value) };
};

export const readForm = (module, form) => {
  const data = new FormData(form);
  const raw = Object.fromEntries(data);
  return Object.fromEntries(
    FORMS[module].fields.flatMap(({ name, kind = 'text' }) =>
      kind === 'many' ? [[name, data.getAll(name)]] : name in raw ? [[name, READ[kind](raw[name])]] : [],
    ),
  );
};
