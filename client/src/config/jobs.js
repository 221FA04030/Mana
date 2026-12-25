import { formatPrice } from '../lib/format.js';
import { t, words } from '../i18n/t.js';

/** Jobs: the choices the API knows, in its own names. */
export const JOB_CATEGORIES = words({
  software_it: 'jobs.softwareAndIt',
  sales_marketing: 'jobs.salesAndMarketing',
  retail_shops: 'jobs.retailAndShops',
  hospitality_hotels: 'jobs.hospitalityAndHotels',
  restaurants: 'common.restaurants',
  delivery_logistics: 'jobs.deliveryAndLogistics',
  office_administration: 'jobs.officeAndAdministration',
  teaching_education: 'jobs.teachingAndEducation',
  healthcare: 'jobs.healthcare',
  manufacturing: 'jobs.manufacturing',
  part_time: 'jobs.partTimeJobs',
  other: 'jobs.otherJobs',
});
export const JOB_ICONS = {
  software_it: 'devices',
  sales_marketing: 'campaign',
  retail_shops: 'storefront_outline',
  hospitality_hotels: 'hotel',
  restaurants: 'restaurant',
  delivery_logistics: 'local_shipping',
  office_administration: 'description',
  teaching_education: 'school',
  healthcare: 'health_and_safety',
  manufacturing: 'factory',
  part_time: 'schedule',
  other: 'work',
};
export const EMPLOYMENT_TYPES = words({
  full_time: 'jobs.fullTime',
  part_time: 'jobs.partTime',
  contract: 'jobs.contract',
  temporary: 'jobs.temporary',
  internship: 'jobs.internship',
});
export const EXPERIENCE = words({
  none: 'jobs.noExperienceNeeded',
  under_2: 'jobs.upTo2Years',
  '2_to_5': 'jobs.n2To5Years',
  over_5: 'jobs.over5Years',
});
export const SALARY_PER = words({
  month: 'jobs.aMonth',
  day: 'jobs.aDay',
  hour: 'jobs.anHour',
  year: 'jobs.aYear',
});
export const APPLY_BY = words({ mana: 'jobs.onManatenali', link: 'jobs.onOurOwnPage' });
export const JOB_SORTS = words({ '': 'common.newestFirst', salary: 'jobs.highestSalary' });

/** Monthly pay to choose from. The API compares daily, hourly and yearly pay with it too. */
const MONTHLY = [8000, 12000, 15000, 20000, 30000, 50000];

/** For the filter dialog; the locality is always there. */
export const JOB_FILTERS = [
  {
    name: 'employmentType',
    get label() {
      return t('jobs.employmentType');
    },
    options: EMPLOYMENT_TYPES,
  },
  {
    name: 'experience',
    get label() {
      return t('jobs.experience');
    },
    options: EXPERIENCE,
  },
  {
    name: 'minSalary',
    get label() {
      return t('jobs.monthlySalary');
    },
    get options() {
      return Object.fromEntries(
        MONTHLY.map((amount) => [amount, t('jobs.amountOrMore', { amount: formatPrice(amount) })]),
      );
    },
  },
];

/** ["₹10,000", "₹14,000"], or as much of it as is known. */
export const salaryOf = ({ salaryFrom, salaryTo }) =>
  [...new Set([salaryFrom, salaryTo].filter(Boolean))].map(formatPrice);
