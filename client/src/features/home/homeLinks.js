/**
 * The ways into the site that Home shows. `modules` are the categories behind a link: it goes once an
 * administrator has switched them all off, and leads to the first that is on (`to`, or that category's page).
 */
const FOOD = {
  modules: ['restaurants', 'streetfood'],
  to: { restaurants: '/restaurants', streetfood: '/street-food' },
};

/** The row under the header. */
export const CATEGORIES = [
  { label: 'All', icon: 'apps', to: '/' },
  { label: 'Food', icon: 'restaurant', ...FOOD },
  { label: 'Bike & Car Rentals', icon: 'car_rental', modules: ['rentals'], to: '/rentals' },
  { label: 'Buy & Sell', icon: 'sell', modules: ['marketplace'], to: '/marketplace' },
  { label: 'Events', icon: 'celebration', modules: ['events'], to: '/events' },
  { label: 'Offers', icon: 'percent_discount', modules: ['offers'], to: '/offers' },
  { label: 'Services', icon: 'handyman', modules: ['services'], to: '/services' },
  { label: 'Community', icon: 'forum_fill', modules: ['community'], to: '/community' },
  { label: 'More', icon: 'more_horiz', to: '/explore' },
];

/** The photo cards. `photo` is one of config/photos.js. */
export const FEATURES = [
  { label: 'Food & Restaurants', about: 'Meals and street food', photo: 'meals', ...FOOD },
  {
    label: 'Bike & Car Rentals',
    about: 'By the day, week or month',
    photo: 'bose-road',
    modules: ['rentals'],
    to: '/rentals',
  },
  {
    label: 'Buy & Sell Marketplace',
    about: 'Second-hand things in town',
    photo: 'market',
    modules: ['marketplace'],
    to: '/marketplace',
  },
  {
    label: 'House Rentals',
    about: 'Flats, houses and rooms',
    photo: 'apartments',
    modules: ['houses'],
    to: '/houses',
  },
  {
    label: 'Events & Offers & Ads',
    about: "What's on around town",
    photo: 'kuchipudi',
    modules: ['promotions'],
    to: '/promotions',
  },
  {
    label: 'Local Businesses',
    about: 'Shops around town',
    photo: 'gandhi-chowk',
    modules: ['businesses'],
    to: '/businesses',
  },
  {
    label: 'Services',
    about: 'Electricians, tailors, tutors',
    photo: 'tailor',
    modules: ['services'],
    to: '/services',
  },
  {
    label: 'Community',
    about: 'Posts from people nearby',
    photo: 'street-crowd',
    modules: ['community'],
    to: '/community',
  },
];

/** The links to show, each with the one address it opens. */
export const shownLinks = (links, isShown) =>
  links.flatMap(({ modules, to, ...link }) => {
    const first = modules?.find(isShown);
    if (modules && !first) return [];
    return [{ ...link, to: typeof to === 'string' ? to : to[first] }];
  });
