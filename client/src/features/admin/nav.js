import { contentPermission } from '../../lib/access.js';
import { t, withWords } from '../../i18n/t.js';

const section = (key, label, icon, noun) => ({
  key,
  to: `/admin/${key}`,
  get label() {
    return t(label);
  },
  get noun() {
    return t(noun);
  },
  icon,
  need: contentPermission(key, 'view'),
});

/** The modules with a list of their own. `key` is the API's module name. */
export const SECTIONS = [
  section('community', 'navigation.community', 'forum', 'common.post3'),
  section('marketplace', 'common.buyAndSell', 'sell', 'common.listing'),
  section('bikes', 'common.bikeRentals', 'two_wheeler', 'listings.bike'),
  section('cars', 'common.carRentals', 'directions_car', 'listings.car'),
  section('houses', 'common.houseRentals', 'home_work', 'listings.home'),
  section('restaurants', 'common.restaurants', 'restaurant', 'admin.restaurant'),
  section('streetfood', 'common.streetFood', 'ramen_dining', 'admin.foodStall'),
  section('hotels', 'common.hotels', 'hotel', 'admin.hotel'),
  section('services', 'common.services', 'handyman', 'admin.service'),
  section('businesses', 'common.businesses', 'storefront', 'admin.business'),
  section('jobs', 'common.jobs', 'work', 'jobs.job'),
  section('events', 'common.events', 'celebration', 'common.event'),
  section('offers', 'admin.offersAndAds', 'sell', 'common.promotion'),
];
/** Some modules have permissions of their own but share one list, as they share a page on the site. */
export const RENTALS = ['bikes', 'cars'];
export const PROMOTIONS = ['events', 'offers']; // advertisements are offers to the API
const shared = (parts, ...item) =>
  withWords(section(...item), { parts, need: parts.map((key) => contentPermission(key, 'view')) });
const SHARED = [
  shared(RENTALS, 'rentals', 'common.rentals', 'car_rental', 'admin.rental'),
  shared(PROMOTIONS, 'promotions', 'common.eventsAndPromotions', 'celebration', 'common.promotion'),
];
export const SECTION = Object.fromEntries([...SECTIONS, ...SHARED].map((item) => [item.key, item]));
const MENU = SECTIONS.flatMap((item) => {
  const list = SHARED.find(({ parts }) => parts.includes(item.key));
  if (!list) return [item];
  return item.key === list.parts[0] ? [list] : [];
});
/** Photographs of Tenali for Home. The API calls them sights: a place, to it, is a restaurant, hotel or business. */
const PLACES = {
  to: '/admin/places',
  get label() {
    return t('admin.places');
  },
  icon: 'photo_camera',
  need: 'sights.view',
};
/** Modules whose content an administrator approves. */
const APPROVES = SECTIONS.filter(({ key }) => key !== 'community').map(({ key }) =>
  contentPermission(key, 'approve'),
);

/** The menu. `need` is a permission, or several of which one is enough; without it every administrator has it. */
export const NAV = [
  {
    get title() {
      return t('admin.overview');
    },
    items: [
      {
        to: '/admin',
        get label() {
          return t('admin.dashboard');
        },
        icon: 'dashboard',
        isExact: true,
      },
      {
        to: '/admin/analytics',
        get label() {
          return t('admin.analytics');
        },
        icon: 'monitoring',
        need: 'analytics.view',
      },
    ],
  },
  {
    get title() {
      return t('admin.management');
    },
    items: [
      {
        to: '/admin/users',
        get label() {
          return t('admin.users');
        },
        icon: 'group',
        need: 'users.view',
      },
      {
        to: '/admin/roles',
        get label() {
          return t('admin.rolesAndPermissions');
        },
        icon: 'shield_person',
        need: 'roles.view',
      },
      ...MENU,
      PLACES,
    ],
  },
  {
    get title() {
      return t('common.moderation');
    },
    items: [
      {
        to: '/admin/approvals',
        get label() {
          return t('admin.approvalCenter');
        },
        icon: 'fact_check',
        need: APPROVES,
        count: 'waiting',
      },
      {
        to: '/admin/reports',
        get label() {
          return t('admin.reports');
        },
        icon: 'flag',
        need: 'reports.view',
        count: 'reports',
      },
      {
        to: '/admin/moderation',
        get label() {
          return t('admin.contentModeration');
        },
        icon: 'gavel',
        need: 'community.view',
      },
    ],
  },
  {
    get title() {
      return t('admin.communication');
    },
    items: [
      {
        to: '/admin/notifications',
        get label() {
          return t('navigation.notifications');
        },
        icon: 'notifications',
      },
      {
        to: '/admin/announcements',
        get label() {
          return t('admin.announcements');
        },
        icon: 'campaign',
        need: 'announcements.view',
      },
    ],
  },
  {
    get title() {
      return t('admin.system');
    },
    items: [
      {
        to: '/admin/audit',
        get label() {
          return t('admin.auditLogs');
        },
        icon: 'history',
        need: 'audit.view',
      },
      {
        to: '/admin/settings',
        get label() {
          return t('admin.platformSettings');
        },
        icon: 'settings',
        need: 'settings.view',
      },
      {
        to: '/admin/profile',
        get label() {
          return t('admin.adminProfile2');
        },
        icon: 'person',
      },
    ],
  },
];

const ITEMS = NAV.flatMap((part) =>
  part.items.map((item) =>
    withWords(item, {
      get group() {
        return part.title;
      },
    }),
  ),
);

export const mayOpen = (user, { need }) =>
  !need || [need].flat().some((permission) => user.permissions.includes(permission));

/** The menu item an address belongs to: /admin/users/42 is under Users. */
export function itemFor(pathname) {
  // One bike or event is under the list it shares, but needs the permission of its own module.
  for (const { key: list, parts } of SHARED) {
    const part = parts.find((key) => pathname.startsWith(`${SECTION[key].to}/`));
    if (part) return { ...ITEMS.find(({ key }) => key === list), need: SECTION[part].need };
  }
  return ITEMS.filter(({ to, isExact }) => pathname === to || (!isExact && pathname.startsWith(`${to}/`))).at(
    -1,
  );
}
