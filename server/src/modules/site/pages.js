/** The site's addresses, so unknown ones can answer 404. The pages themselves are in client/src/app/routes.jsx. */

/**
 * Mana Tenali is for signed-in members, so visitors and search engines only ever see the sign-in page.
 * Only the front door is for search engines, and no page's head says more about it than the site's name.
 */
export const FRONT_DOOR = '/';

const SECTIONS = new Set([
  '/community',
  '/marketplace',
  '/rentals',
  '/bikes', // now part of /rentals; the app sends people on
  '/cars',
  '/houses',
  '/street-food',
  '/jobs',
  '/restaurants',
  '/hotels',
  '/services',
  '/businesses',
  '/events',
  '/offers',
  '/ads',
  '/promotions',
  '/explore',
  '/help',
  '/about',
  '/photo-credits',
  '/privacy',
  '/terms',
  '/delete-account',
]);

const ONE_TASK =
  /^\/(search|activity|profile|profile\/(edit|security|permissions)|notifications|review|reports|login|signup|forgot-password|reset-password|community\/new|promotions\/new|ads\/new|rentals\/(new|manage)|(listings|places|events|offers|jobs|street-food)\/(new|[0-9a-f]{24}\/edit)|jobs\/[0-9a-f]{24}\/applications)$/;

const ITEM =
  /^\/(posts|listings|places|events|offers|jobs|street-food|people|announcements|submissions\/(listing|place|event|promotion|job|stall))\/[0-9a-f]{24}$/;

/** Whether the app has a page at this address (it still decides whether the item exists). */
export const isAppPage = (path) =>
  path === FRONT_DOOR || SECTIONS.has(path) || ONE_TASK.test(path) || ITEM.test(path);
