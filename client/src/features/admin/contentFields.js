import { LISTING_TYPES } from '../../config/listingTypes.js';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { TOPICS } from '../../config/topics.js';
import { fromTimeBox, toDateBox, toTimeBox } from '../../lib/tenaliTime.js';
import { t, withWords, words } from '../../i18n/t.js';

/**
 * The boxes for editing any module's content. `kind` says how the box is read: text, number, boolean, time or
 * day. An empty optional box is left out. The API checks everything with the members' own rules.
 */
const TITLE = {
  name: 'title',
  get label() {
    return t('common.title');
  },
  maxLength: 100,
};
const NAME = {
  name: 'name',
  get label() {
    return t('common.name');
  },
  maxLength: 100,
};
const LOCALITY = {
  name: 'locality',
  get label() {
    return t('common.locality');
  },
  isLocality: true,
};
const ADDRESS = {
  name: 'address',
  get label() {
    return t('common.addressOptional');
  },
  maxLength: 160,
};
const ABOUT = {
  name: 'description',
  get label() {
    return t('common.descriptionOptional');
  },
  maxLength: 2000,
  isLong: true,
};
const PHONE = {
  name: 'phone',
  get label() {
    return t('common.phoneNumber');
  },
  type: 'tel',
  maxLength: 20,
};

const listing = (type) => [
  TITLE,
  {
    name: 'price',
    get label() {
      return LISTING_TYPES[type].priceLabel;
    },
    kind: 'number',
  },
  ...LISTING_TYPES[type].fields,
  LOCALITY,
  ADDRESS,
  PHONE,
  ABOUT,
];
const place = (type) => [
  NAME,
  {
    name: 'category',
    get label() {
      return t('common.kind');
    },
    maxLength: 60,
    get hint() {
      return PLACE_TYPES[type].categoryHint;
    },
  },
  LOCALITY,
  ...PLACE_TYPES[type].fields.map((field) =>
    field.type === 'number' ? withWords(field, { kind: 'number' }) : field,
  ),
  {
    name: 'hours',
    get label() {
      return t('common.openingHoursOptional');
    },
    maxLength: 120,
  },
  ABOUT,
];

export const FORMS = {
  community: {
    purpose: 'post',
    max: 4,
    fields: [
      {
        name: 'text',
        get label() {
          return t('admin.text');
        },
        maxLength: 1000,
        isLong: true,
      },
      withWords(LOCALITY, {
        get label() {
          return t('admin.localityOptional');
        },
      }),
      {
        name: 'topic',
        get label() {
          return t('admin.topicOptional');
        },
        options: withWords(words({ '': 'admin.none' }), TOPICS),
        initial: '',
      },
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
        get label() {
          return t('common.kindOfEventOptional');
        },
        options: withWords(words({ '': 'admin.none' }), EVENT_CATEGORIES),
        initial: '',
      },
      {
        name: 'startsAt',
        get label() {
          return t('common.starts');
        },
        kind: 'time',
      },
      {
        name: 'endsAt',
        get label() {
          return t('common.ends');
        },
        kind: 'time',
      },
      {
        name: 'venue',
        get label() {
          return t('common.venue');
        },
        maxLength: 120,
      },
      LOCALITY,
      {
        name: 'organizer',
        get label() {
          return t('common.organizerOptional');
        },
        maxLength: 80,
      },
      {
        name: 'price',
        get label() {
          return t('common.entryFeeOptional');
        },
        kind: 'number',
        get hint() {
          return t('admin.n0MeansFree');
        },
      },
      {
        name: 'registrationUrl',
        get label() {
          return t('common.registrationPageOptional');
        },
        type: 'url',
        maxLength: 500,
      },
      withWords(PHONE, {
        get label() {
          return t('common.phoneNumberOptional');
        },
      }),
      ABOUT,
    ],
  },
  offers: {
    purpose: 'promotion',
    max: 1,
    fields: [
      {
        name: 'placement',
        get label() {
          return t('common.type');
        },
        options: words({ offer: 'common.offer', banner: 'admin.advertisement' }),
        initial: 'offer',
      },
      withWords(TITLE, { maxLength: 80 }),
      {
        name: 'subtitle',
        get label() {
          return t('common.shortDescription');
        },
        maxLength: 140,
      },
      withWords(ABOUT, {
        get label() {
          return t('common.moreDetailsOptional');
        },
      }),
      {
        name: 'businessName',
        get label() {
          return t('admin.businessOrAdvertiserNameOptional');
        },
        maxLength: 80,
        get hint() {
          return t('admin.neededWhenItIsFor');
        },
      },
      {
        name: 'originalPrice',
        get label() {
          return t('common.originalPriceOptional');
        },
        kind: 'number',
        onlyFor: 'offer',
      },
      {
        name: 'offerPrice',
        get label() {
          return t('common.priceNowOptional');
        },
        kind: 'number',
        onlyFor: 'offer',
      },
      {
        name: 'discountPercent',
        get label() {
          return t('common.discountOptional');
        },
        kind: 'number',
        onlyFor: 'offer',
        get hint() {
          return t('admin.workedOutWhenBothPrices');
        },
      },
      withWords(LOCALITY, {
        get label() {
          return t('admin.localityOptional');
        },
        onlyFor: 'offer',
      }),
      withWords(ADDRESS, { maxLength: 120, onlyFor: 'offer' }),
      {
        name: 'link',
        get label() {
          return t('common.webAddressOptional');
        },
        type: 'url',
        maxLength: 500,
        onlyFor: 'banner',
      },
      {
        name: 'ctaText',
        get label() {
          return t('common.buttonTextOptional');
        },
        maxLength: 24,
        onlyFor: 'banner',
      },
      withWords(PHONE, {
        get label() {
          return t('common.phoneNumberOptional');
        },
      }),
      {
        name: 'code',
        get label() {
          return t('common.codeOptional');
        },
        maxLength: 20,
        onlyFor: 'offer',
      },
      {
        name: 'tone',
        get label() {
          return t('admin.colour');
        },
        options: words({
          mint: 'common.green',
          blue: 'common.blue',
          coral: 'common.pink',
          amber: 'common.yellow',
        }),
        initial: 'mint',
        onlyFor: 'banner',
      },
      {
        name: 'startsAt',
        get label() {
          return t('common.firstDay');
        },
        kind: 'day',
      },
      {
        name: 'endsAt',
        get label() {
          return t('common.lastDay');
        },
        kind: 'day',
        get hint() {
          return t('common.upTo90Days');
        },
      },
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
