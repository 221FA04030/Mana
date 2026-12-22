import { contentPermission } from '../../lib/access.js';

const section = (key, label, icon, noun) => ({
  key,
  to: `/admin/${key}`,
  label,
  icon,
  noun,
  need: contentPermission(key, 'view'),
});

/** The modules with a list of their own. `key` is the API's module name. */
export const SECTIONS = [
  section('community', 'Community', 'forum', 'post'),
  section('marketplace', 'Buy & Sell', 'sell', 'listing'),
  section('bikes', 'Bike Rentals', 'two_wheeler', 'bike'),
  section('cars', 'Car Rentals', 'directions_car', 'car'),
  section('houses', 'House Rentals', 'home_work', 'home'),
  section('restaurants', 'Restaurants', 'restaurant', 'restaurant'),
  section('streetfood', 'Street Food', 'ramen_dining', 'food stall'),
  section('hotels', 'Hotels', 'hotel', 'hotel'),
  section('services', 'Services', 'handyman', 'service'),
  section('businesses', 'Businesses', 'storefront', 'business'),
  section('events', 'Events', 'celebration', 'event'),
  section('offers', 'Offers & Ads', 'sell', 'promotion'),
];
/** Some modules have permissions of their own but share one list, as they share a page on the site. */
export const RENTALS = ['bikes', 'cars'];
export const PROMOTIONS = ['events', 'offers']; // advertisements are offers to the API
const shared = (parts, ...item) => ({
  ...section(...item),
  parts,
  need: parts.map((key) => contentPermission(key, 'view')),
});
const SHARED = [
  shared(RENTALS, 'rentals', 'Rentals', 'car_rental', 'rental'),
  shared(PROMOTIONS, 'promotions', 'Events & Promotions', 'celebration', 'promotion'),
];
export const SECTION = Object.fromEntries([...SECTIONS, ...SHARED].map((item) => [item.key, item]));
const MENU = SECTIONS.flatMap((item) => {
  const list = SHARED.find(({ parts }) => parts.includes(item.key));
  if (!list) return [item];
  return item.key === list.parts[0] ? [list] : [];
});
/** Modules whose content an administrator approves. */
const APPROVES = SECTIONS.filter(({ key }) => key !== 'community').map(({ key }) =>
  contentPermission(key, 'approve'),
);

/** The menu. `need` is a permission, or several of which one is enough; without it every administrator has it. */
export const NAV = [
  {
    title: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: 'dashboard', isExact: true },
      { to: '/admin/analytics', label: 'Analytics', icon: 'monitoring', need: 'analytics.view' },
    ],
  },
  {
    title: 'Management',
    items: [
      { to: '/admin/users', label: 'Users', icon: 'group', need: 'users.view' },
      { to: '/admin/roles', label: 'Roles & Permissions', icon: 'shield_person', need: 'roles.view' },
      ...MENU,
    ],
  },
  {
    title: 'Moderation',
    items: [
      {
        to: '/admin/approvals',
        label: 'Approval Center',
        icon: 'fact_check',
        need: APPROVES,
        count: 'waiting',
      },
      { to: '/admin/reports', label: 'Reports', icon: 'flag', need: 'reports.view', count: 'reports' },
      { to: '/admin/moderation', label: 'Content Moderation', icon: 'gavel', need: 'community.view' },
    ],
  },
  {
    title: 'Communication',
    items: [
      { to: '/admin/notifications', label: 'Notifications', icon: 'notifications' },
      { to: '/admin/announcements', label: 'Announcements', icon: 'campaign', need: 'announcements.view' },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/admin/audit', label: 'Audit Logs', icon: 'history', need: 'audit.view' },
      { to: '/admin/settings', label: 'Platform Settings', icon: 'settings', need: 'settings.view' },
      { to: '/admin/profile', label: 'Admin Profile', icon: 'person' },
    ],
  },
];

const ITEMS = NAV.flatMap(({ title, items }) => items.map((item) => ({ ...item, group: title })));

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
