import { t } from '../../i18n/t.js';

/** What each reviewed form must have before its next step. The API checks everything again when it is sent. */
const atLeast = (length, key) => (value) => value.length >= length || t(key);
const isPhone = (value) =>
  /^[1-9]\d{9}$/.test(value.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, ''));
const phone = (value) => !value || isPhone(value) || t('review.enterA10DigitPhone');
const isWhole = (value) => /^\d+$/.test(value);
const optionalRupees = (value) => !value || isWhole(value) || t('common.useWholeRupees');
const locality = atLeast(1, 'common.chooseALocality');
const isPast = (value) => new Date(value) <= new Date();
const MOST_YEARS = 70;

const upTo = (key) => (value, answers) =>
  optionalRupees(value) !== true
    ? t('common.useWholeRupees')
    : !value || (answers[key] && Number(value) >= Number(answers[key])) || t('review.mustNotBeLowerThan');

export const PLACE_RULES = {
  name: atLeast(2, 'review.enterTheName'),
  category: atLeast(2, 'review.sayWhatKindItIs'),
  priceFrom: optionalRupees,
  priceTo: upTo('priceFrom'),
  experienceYears: (value) =>
    !value ||
    (isWhole(value) && Number(value) <= MOST_YEARS) ||
    t('review.useAWholeNumberUp', { most_years: MOST_YEARS }),
  locality,
  address: (value, { type }) => type === 'service' || value.length >= 3 || t('review.enterTheAddress'),
  phone: (value, { type }) => (type === 'service' && !value ? t('review.enterA10DigitPhone') : phone(value)),
};

export const EVENT_RULES = {
  name: atLeast(3, 'review.enterTheName'),
  startsAt: atLeast(1, 'review.chooseWhenItStarts'),
  endsAt: (value, { startsAt }) => {
    if (!value) return t('review.chooseWhenItEnds');
    if (startsAt && value <= startsAt) return t('review.itMustEndAfterIt');
    return !isPast(`${value}:00+05:30`) || t('review.thisTimeHasAlreadyPassed');
  },
  venue: atLeast(2, 'review.enterTheVenue'),
  locality,
  price: optionalRupees,
  phone,
};

export const STALL_RULES = {
  name: atLeast(2, 'review.enterTheName'),
  category: atLeast(1, 'jobs.chooseACategory'),
  priceFrom: optionalRupees,
  priceTo: upTo('priceFrom'),
  locality,
  address: atLeast(3, 'review.enterTheAddress'),
  phone,
};

export const JOB_RULES = {
  title: atLeast(2, 'jobs.enterTheJobTitle'),
  company: atLeast(2, 'jobs.enterTheCompanyName'),
  category: atLeast(1, 'jobs.chooseACategory'),
  employmentType: atLeast(1, 'jobs.chooseTheEmploymentType'),
  experience: atLeast(1, 'jobs.chooseTheExperienceNeeded'),
  description: atLeast(10, 'jobs.describeTheJob'),
  salaryFrom: optionalRupees,
  salaryTo: upTo('salaryFrom'),
  locality,
  applyUrl: (value) => /^(https:\/\/)?[^\s:/]+\.\S+$/.test(value) || t('jobs.enterAnAddressThatStarts'),
  deadline: (value) => !value || !isPast(`${value}T23:59:59+05:30`) || t('review.thisDayHasAlreadyPassed'),
  phone: (value, { email }) => (value || email ? phone(value) : t('jobs.giveAPhoneNumberOr')),
};

/** An offer for one of the person's own places or events already says who and where. */
export const PROMOTION_RULES = {
  title: atLeast(3, 'common.giveItATitle'),
  subtitle: atLeast(3, 'review.sayWhatPeopleGet'),
  originalPrice: optionalRupees,
  offerPrice: (value, { originalPrice }) =>
    optionalRupees(value) !== true
      ? t('common.useWholeRupees')
      : !value || !originalPrice || Number(value) < Number(originalPrice) || t('review.itMustBeLowerThan'),
  startsAt: atLeast(1, 'review.chooseTheFirstDay'),
  endsAt: (value, { startsAt }) => {
    if (!value) return t('review.chooseTheLastDay');
    if (startsAt && value < startsAt) return t('review.theLastDayMustNot');
    return !isPast(`${value}T23:59:59+05:30`) || t('review.thisDayHasAlreadyPassed');
  },
  businessName: (value, { target }) => Boolean(target || value) || t('review.enterTheBusinessName'),
  locality: (value, { target }) => Boolean(target || value) || t('common.chooseALocality'),
  phone: (value, { target, placement }) =>
    placement === 'offer' && !target && !value ? t('review.enterAPhoneNumber') : phone(value),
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
