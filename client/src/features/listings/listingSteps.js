import { t, words } from '../../i18n/t.js';

/** The steps of each form, with the API's fields each one asks for. */
export const RENTAL_STEPS = [
  {
    get label() {
      return t('common.basicDetails');
    },
    get next() {
      return t('listings.nextVehicleInfo');
    },
    fields: ['title', 'price', 'available'],
  },
  {
    get label() {
      return t('listings.vehicleInfo');
    },
    get next() {
      return t('common.nextLocation');
    },
    fields: [
      ...['brand', 'kind', 'fuel', 'gearbox', 'seats', 'ac', 'driver'],
      ...['pricePerHour', 'pricePerWeek', 'pricePerMonth'],
    ],
  },
  {
    get label() {
      return t('listings.locationAndConditions');
    },
    get next() {
      return t('common.nextPhotos');
    },
    fields: ['terms', 'locality', 'address', 'description'],
  },
  {
    get label() {
      return t('common.photosAndContact');
    },
    fields: ['photoIds', 'phone'],
  },
];
export const ITEM_STEPS = [
  {
    get label() {
      return t('common.basicDetails');
    },
    get next() {
      return t('listings.nextItemDetails');
    },
    fields: ['title', 'price', 'category'],
  },
  {
    get label() {
      return t('listings.itemDetails');
    },
    get next() {
      return t('common.nextLocation');
    },
    fields: ['condition', 'description'],
  },
  {
    get label() {
      return t('common.location');
    },
    get next() {
      return t('common.nextPhotos');
    },
    fields: ['locality', 'address'],
  },
  {
    get label() {
      return t('common.photosAndContact');
    },
    fields: ['photoIds', 'phone'],
  },
];
export const HOME_STEPS = [
  {
    get label() {
      return t('common.basicDetails');
    },
    get next() {
      return t('listings.nextHomeDetails');
    },
    fields: ['title', 'price'],
  },
  {
    get label() {
      return t('listings.homeDetails');
    },
    get next() {
      return t('common.nextLocation');
    },
    fields: ['kind', 'bedrooms', 'furnishing', 'suits', 'description'],
  },
  {
    get label() {
      return t('common.location');
    },
    get next() {
      return t('common.nextPhotos');
    },
    fields: ['locality', 'address'],
  },
  {
    get label() {
      return t('common.photosAndContact');
    },
    fields: ['photoIds', 'phone'],
  },
];

const isWhole = (value) => /^\d+$/.test(value) && Number(value) >= 1;
const isMobile = (value) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(value.replace(/[\s()-]/g, ''));
const optionalPrice = (value) => !value || isWhole(value) || t('common.useWholeRupees');

/** The API checks everything again when it is sent; these are its rules for what each step must have. */
const RULES = {
  title: (value) => value.length >= 3 || t('common.giveItATitle'),
  price: (value) => isWhole(value) || t('listings.enterAPriceInWhole'),
  seats: (value) => (isWhole(value) && value >= 2 && value <= 20) || t('listings.enter2To20Seats'),
  pricePerHour: optionalPrice,
  pricePerWeek: optionalPrice,
  pricePerMonth: optionalPrice,
  locality: (value) => Boolean(value) || t('common.chooseALocality'),
  phone: (value) => isMobile(value) || t('listings.enterA10DigitMobile'),
};
const WHEN_NEW = words({
  brand: 'listings.chooseTheBrand',
  kind: 'listings.chooseTheType',
  fuel: 'listings.chooseTheFuel',
  gearbox: 'listings.chooseTheTransmission',
  category: 'listings.chooseACategory',
  condition: 'listings.chooseTheCondition',
});

/** What is wrong in one step, as { field: message }. `form.elements` says which questions there are. */
export function problemsIn({ fields }, form, isNew) {
  const answers = new FormData(form);
  const found = {};
  for (const name of fields) {
    if (!form.elements.namedItem(name)) continue;
    const value = String(answers.get(name) ?? '').trim();
    const said = RULES[name]?.(value) ?? true;
    if (said !== true) found[name] = said;
    else if (isNew && WHEN_NEW[name] && !value) found[name] = WHEN_NEW[name];
  }
  return found;
}
