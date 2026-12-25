/**
 * Everything an administrator can be allowed to do, and the roles Mana Tenali starts with. Pure data: it
 * imports nothing, so any module can use it. A permission is "group.action", for example "users.suspend".
 */
const CONTENT = ['view', 'create', 'update', 'delete', 'approve'];

export const PERMISSION_GROUPS = Object.freeze({
  users: { label: 'Users', actions: ['view', 'create', 'update', 'delete', 'suspend', 'verify'] },
  community: { label: 'Community', actions: ['view', 'create', 'edit', 'delete', 'moderate'] },
  marketplace: { label: 'Buy & Sell', actions: CONTENT },
  bikes: { label: 'Bike Rentals', actions: CONTENT },
  cars: { label: 'Car Rentals', actions: CONTENT },
  houses: { label: 'House Rentals', actions: CONTENT },
  restaurants: { label: 'Restaurants', actions: CONTENT },
  streetfood: { label: 'Street Food', actions: CONTENT },
  jobs: { label: 'Jobs', actions: CONTENT },
  hotels: { label: 'Hotels', actions: CONTENT },
  services: { label: 'Services', actions: CONTENT },
  businesses: { label: 'Businesses', actions: ['view', 'create', 'update', 'delete', 'verify'] },
  events: { label: 'Events', actions: CONTENT },
  offers: { label: 'Offers & Ads', actions: CONTENT },
  sights: { label: 'Places on Home', actions: ['view', 'create', 'update', 'delete'] },
  reports: { label: 'Reports', actions: ['view', 'investigate', 'resolve'] },
  announcements: { label: 'Announcements', actions: ['view', 'send'] },
  analytics: { label: 'Analytics', actions: ['view', 'export'] },
  roles: { label: 'Roles', actions: ['view', 'create', 'update', 'delete', 'assign'] },
  settings: { label: 'Settings', actions: ['view', 'update'] },
  audit: { label: 'Audit Logs', actions: ['view', 'export'] },
});

export const ALL_PERMISSIONS = Object.freeze(
  Object.entries(PERMISSION_GROUPS).flatMap(([group, { actions }]) => actions.map((a) => `${group}.${a}`)),
);

/** The admin's modules: which kind of content each holds, and which of its types. */
export const MODULES = Object.freeze({
  community: { kind: 'post' },
  marketplace: { kind: 'listing', type: 'product' },
  bikes: { kind: 'listing', type: 'bike' },
  cars: { kind: 'listing', type: 'car' },
  houses: { kind: 'listing', type: 'house' },
  restaurants: { kind: 'place', type: 'restaurant' },
  streetfood: { kind: 'stall' },
  jobs: { kind: 'job' },
  hotels: { kind: 'place', type: 'hotel' },
  services: { kind: 'place', type: 'service' },
  businesses: { kind: 'place', type: 'business' },
  events: { kind: 'event' },
  offers: { kind: 'promotion' },
});
export const MODULE_NAMES = Object.freeze(Object.keys(MODULES));

/** The module a stored thing belongs to: moduleOf('place', 'hotel') is "hotels". Undefined when there is none. */
export const moduleOf = (kind, type) =>
  MODULE_NAMES.find((name) => MODULES[name].kind === kind && [undefined, type].includes(MODULES[name].type));

/** Some groups name an action their own way: approving a business is "verify". */
const NAMED = {
  community: { update: 'edit', approve: 'moderate' },
  businesses: { approve: 'verify' },
};
export const contentPermission = (module, action) => `${module}.${NAMED[module]?.[action] ?? action}`;

const every = (modules, ...actions) =>
  modules.flatMap((module) => actions.map((action) => contentPermission(module, action)));
const group = (name) => PERMISSION_GROUPS[name].actions.map((action) => `${name}.${action}`);
const without = (list, ...left) => list.filter((permission) => !left.includes(permission));

export const SUPER_ADMIN = 'super_admin';
/** What a person is without any admin access. All but "user" are a badge (see publicRoles.js) and grant nothing. */
export const MEMBER_ROLES = Object.freeze(['user', 'creator', 'trusted', 'owner', 'official']);

/** Built-in roles. Their permissions are the starting point; a Super Admin can change all but the first. */
export const DEFAULT_ROLES = Object.freeze([
  {
    key: SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full access to everything, including roles, security settings and audit logs.',
    permissions: ALL_PERMISSIONS,
  },
  {
    key: 'admin',
    name: 'Admin',
    description: 'Runs the platform day to day. Cannot change roles or protected security settings.',
    permissions: [
      ...without(group('users'), 'users.delete'),
      ...every(MODULE_NAMES, ...CONTENT),
      ...group('sights'),
      ...group('reports'),
      ...group('announcements'),
      ...group('analytics'),
      'roles.view',
      'settings.view',
      'audit.view',
    ],
  },
  {
    key: 'moderator',
    name: 'Moderator',
    description: 'Handles reports, approvals and unsuitable content.',
    permissions: [...every(MODULE_NAMES, 'view', 'approve', 'delete'), ...group('reports'), 'users.view'],
  },
  {
    key: 'content_manager',
    name: 'Content Manager',
    description: 'Looks after community posts, events, offers and the places on Home.',
    permissions: [
      ...every(['community', 'events', 'offers'], 'view', 'create', 'update', 'delete'),
      ...every(['events', 'offers'], 'approve'),
      ...group('sights'),
      'businesses.view',
      'businesses.update',
    ],
  },
  {
    key: 'business_manager',
    name: 'Business Manager',
    description: 'Reviews, verifies and updates businesses, places and jobs.',
    permissions: every(
      ['businesses', 'restaurants', 'streetfood', 'jobs', 'hotels', 'services'],
      'view',
      'create',
      'update',
      'approve',
    ),
  },
  {
    key: 'support',
    name: 'Support Staff',
    description: 'Helps members: sees account details and what people report.',
    permissions: ['users.view', 'reports.view', 'reports.investigate'],
  },
  {
    key: 'analyst',
    name: 'Analyst',
    description: 'Reads analytics. Cannot change anything.',
    permissions: ['analytics.view', 'analytics.export'],
  },
]);
