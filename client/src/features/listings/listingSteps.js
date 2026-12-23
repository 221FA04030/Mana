/** The steps of each form, with the API's fields each one asks for. */
export const RENTAL_STEPS = [
  { label: 'Basic Details', next: 'Next: Vehicle Info', fields: ['title', 'price', 'available'] },
  {
    label: 'Vehicle Info',
    next: 'Next: Location',
    fields: [
      ...['brand', 'kind', 'fuel', 'gearbox', 'seats', 'ac', 'driver'],
      ...['pricePerHour', 'pricePerWeek', 'pricePerMonth'],
    ],
  },
  {
    label: 'Location & Conditions',
    next: 'Next: Photos',
    fields: ['terms', 'locality', 'address', 'description'],
  },
  { label: 'Photos & Contact', fields: ['photoIds', 'phone'] },
];
export const ITEM_STEPS = [
  { label: 'Basic Details', next: 'Next: Item Details', fields: ['title', 'price', 'category'] },
  { label: 'Item Details', next: 'Next: Location', fields: ['condition', 'description'] },
  { label: 'Location', next: 'Next: Photos', fields: ['locality', 'address'] },
  { label: 'Photos & Contact', fields: ['photoIds', 'phone'] },
];
export const HOME_STEPS = [
  { label: 'Basic Details', next: 'Next: Home Details', fields: ['title', 'price'] },
  {
    label: 'Home Details',
    next: 'Next: Location',
    fields: ['kind', 'bedrooms', 'furnishing', 'suits', 'description'],
  },
  { label: 'Location', next: 'Next: Photos', fields: ['locality', 'address'] },
  { label: 'Photos & Contact', fields: ['photoIds', 'phone'] },
];

const isWhole = (value) => /^\d+$/.test(value) && Number(value) >= 1;
const isMobile = (value) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(value.replace(/[\s()-]/g, ''));
const optionalPrice = (value) => !value || isWhole(value) || 'Use whole rupees';

/** The API checks everything again when it is sent; these are its rules for what each step must have. */
const RULES = {
  title: (value) => value.length >= 3 || 'Give it a title',
  price: (value) => isWhole(value) || 'Enter a price in whole rupees',
  seats: (value) => (isWhole(value) && value >= 2 && value <= 20) || 'Enter 2 to 20 seats',
  pricePerHour: optionalPrice,
  pricePerWeek: optionalPrice,
  pricePerMonth: optionalPrice,
  locality: (value) => Boolean(value) || 'Choose a locality',
  phone: (value) => isMobile(value) || 'Enter a 10-digit mobile number',
};
const WHEN_NEW = {
  brand: 'Choose the brand',
  kind: 'Choose the type',
  fuel: 'Choose the fuel',
  gearbox: 'Choose the transmission',
  category: 'Choose a category',
  condition: 'Choose the condition',
};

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
