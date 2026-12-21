/** The site's addresses, for the head of each page and the sitemap. The pages themselves are in client/src/app/routes.jsx. */

const about = (title, description) => ({ title, description });

/** Pages search engines should show. Titles match what the client sets once it has loaded. */
export const PUBLIC_PAGES = {
  '/': about(
    null,
    'Community, buy and sell, rentals, food, stays, events, services and local offers in Tenali, Andhra Pradesh.',
  ),
  '/community': about('Community', 'Posts, questions and photos from people around Tenali.'),
  '/marketplace': about('Buy & Sell in Tenali', 'New and second-hand things for sale from people in Tenali.'),
  '/bikes': about('Bike Rentals', 'Scooters and motorcycles to rent by the day in Tenali.'),
  '/cars': about('Car Rentals', 'Cars to rent in Tenali, self-drive or with a driver.'),
  '/houses': about('House Rentals', 'Houses, flats, rooms and hostels to rent in Tenali.'),
  '/street-food': about('Street Food in Tenali', 'Punugulu, chaat and other local favourites in Tenali.'),
  '/restaurants': about('Restaurants in Tenali', 'Restaurants, tiffin centres and bakeries in Tenali.'),
  '/hotels': about('Hotels in Tenali', 'Hotels, lodges and guest houses in Tenali.'),
  '/services': about('Services in Tenali', 'Electricians, plumbers, tutors and other services in Tenali.'),
  '/businesses': about('Businesses in Tenali', 'Shops and businesses around Tenali.'),
  '/events': about('Events in Tenali', 'Festivals, college and cultural events coming up in Tenali.'),
  '/offers': about('Offers in Tenali', 'Deals and promotions from businesses in Tenali.'),
  '/explore': about('Explore', 'Everything on Mana Tenali, by category.'),
};

/** Real pages that are personal, for one task, or endless (search): never for search engines. */
const UNLISTED =
  /^\/(search|activity|profile|notifications|review|reports|login|signup|community\/new|(listings|places|events|offers)\/(new|[0-9a-f]{24}\/edit))$/;
export const isUnlisted = (path) => UNLISTED.test(path);

const ITEM = /^\/(posts|listings|places|events|offers|people)\/([0-9a-f]{24})$/;
/** "/places/<id>" -> { section: 'places', id } */
export function matchItem(path) {
  const [, section, id] = ITEM.exec(path) ?? [];
  return section && { section, id };
}
