/**
 * What the signed-in person may do, as the API said in `user.permissions`. It only decides what to show:
 * the API checks every request again by itself.
 */
export const can = (user, permission) => Boolean(user?.permissions?.includes(permission));
export const isStaff = (user) => Boolean(user?.permissions?.length);

const TYPE_MODULES = {
  product: 'marketplace',
  bike: 'bikes',
  car: 'cars',
  house: 'houses',
  restaurant: 'restaurants',
  hotel: 'hotels',
  service: 'services',
  business: 'businesses',
};
const KIND_MODULES = {
  post: 'community',
  event: 'events',
  job: 'jobs',
  stall: 'streetfood',
  promotion: 'offers',
};
export const moduleOf = (kind, type) => KIND_MODULES[kind] ?? TYPE_MODULES[type];

/** Some groups name an action their own way: approving a business is "verify". */
const NAMED = {
  community: { update: 'edit', approve: 'moderate' },
  businesses: { approve: 'verify' },
};
export const contentPermission = (module, action) => `${module}.${NAMED[module]?.[action] ?? action}`;
export const canContent = (user, module, action) => can(user, contentPermission(module, action));
