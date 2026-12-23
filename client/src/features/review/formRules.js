/** What each reviewed form must have before its next step. The API checks everything again when it is sent. */
const atLeast = (length, message) => (value) => value.length >= length || message;
const isPhone = (value) =>
  /^[1-9]\d{9}$/.test(value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''));
const phone = (value) => !value || isPhone(value) || 'Enter a 10-digit phone number';
const isWhole = (value) => /^\d+$/.test(value);
const optionalRupees = (value) => !value || isWhole(value) || 'Use whole rupees';
const locality = atLeast(1, 'Choose a locality');
const isPast = (value) => new Date(value) <= new Date();
const MOST_YEARS = 70;

export const PLACE_RULES = {
  name: atLeast(2, 'Enter the name'),
  category: atLeast(2, 'Say what kind it is'),
  priceFrom: optionalRupees,
  priceTo: (value, { priceFrom }) =>
    optionalRupees(value) !== true
      ? 'Use whole rupees'
      : !value ||
        (priceFrom && Number(value) >= Number(priceFrom)) ||
        'Must not be lower than the starting price',
  experienceYears: (value) =>
    !value || (isWhole(value) && Number(value) <= MOST_YEARS) || `Use a whole number up to ${MOST_YEARS}`,
  locality,
  address: (value, { type }) => type === 'service' || value.length >= 3 || 'Enter the address',
  phone: (value, { type }) => (type === 'service' && !value ? 'Enter a 10-digit phone number' : phone(value)),
};

export const EVENT_RULES = {
  name: atLeast(3, 'Enter the name'),
  startsAt: atLeast(1, 'Choose when it starts'),
  endsAt: (value, { startsAt }) => {
    if (!value) return 'Choose when it ends';
    if (startsAt && value <= startsAt) return 'It must end after it starts';
    return !isPast(`${value}:00+05:30`) || 'This time has already passed';
  },
  venue: atLeast(2, 'Enter the venue'),
  locality,
  price: optionalRupees,
  phone,
};

/** An offer for one of the person's own places or events already says who and where. */
export const PROMOTION_RULES = {
  title: atLeast(3, 'Give it a title'),
  subtitle: atLeast(3, 'Say what people get'),
  originalPrice: optionalRupees,
  offerPrice: (value, { originalPrice }) =>
    optionalRupees(value) !== true
      ? 'Use whole rupees'
      : !value ||
        !originalPrice ||
        Number(value) < Number(originalPrice) ||
        'It must be lower than the original price',
  startsAt: atLeast(1, 'Choose the first day'),
  endsAt: (value, { startsAt }) => {
    if (!value) return 'Choose the last day';
    if (startsAt && value < startsAt) return 'The last day must not be before the first';
    return !isPast(`${value}T23:59:59+05:30`) || 'This day has already passed';
  },
  businessName: (value, { target }) => Boolean(target || value) || 'Enter the business name',
  locality: (value, { target }) => Boolean(target || value) || 'Choose a locality',
  phone: (value, { target, placement }) =>
    placement === 'offer' && !target && !value ? 'Enter a phone number' : phone(value),
};

/** Checks a step against `rules`. `known` is what the page knows better than the form: { type: 'hotel' }. */
export const checkBy =
  (rules, known = {}) =>
  ({ fields }, form) => {
    const answers = {};
    for (const [name, value] of new FormData(form)) answers[name] = String(value).trim();
    Object.assign(answers, known);
    const found = {};
    for (const name of fields) {
      if (!rules[name] || !form.elements.namedItem(name)) continue;
      const said = rules[name](answers[name] ?? '', answers);
      if (said !== true) found[name] = said;
    }
    return found;
  };
