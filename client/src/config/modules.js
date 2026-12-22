/** The platform's modules, in the shortcut-grid order of the reference design. */
export const MODULES = [
  {
    key: 'community',
    path: '/community',
    label: 'Community',
    icon: 'forum_fill',
    tile: 'blue',
    about: 'Posts and updates from people nearby',
  },
  {
    key: 'marketplace',
    path: '/marketplace',
    label: 'Buy & Sell',
    icon: 'sell',
    tile: 'green',
    about: 'Second-hand things from people in town',
  },
  {
    key: 'rentals',
    path: '/rentals',
    label: 'Rentals',
    icon: 'car_rental',
    tile: 'green',
    about: 'Bikes and cars by the day, week or month',
  },
  {
    key: 'houses',
    path: '/houses',
    label: 'House Rentals',
    icon: 'home_work',
    tile: 'red',
    about: 'Houses, flats, rooms and hostels',
  },
  {
    key: 'streetfood',
    path: '/street-food',
    label: 'Street Food',
    icon: 'ramen_dining',
    tile: 'red',
    about: 'Punugulu, chaat and local favourites',
  },
  {
    key: 'restaurants',
    path: '/restaurants',
    label: 'Restaurants',
    icon: 'restaurant',
    tile: 'red',
    about: 'Restaurants, tiffin centres and bakeries',
  },
  {
    key: 'promotions',
    path: '/promotions',
    label: 'Events & Promotions',
    icon: 'celebration',
    tile: 'amber',
    about: 'Events, offers and advertisements',
  },
  {
    key: 'hotels',
    path: '/hotels',
    label: 'Hotels',
    icon: 'hotel',
    tile: 'blue',
    about: 'Hotels, lodges and guest houses',
  },
  {
    key: 'services',
    path: '/services',
    label: 'Services',
    icon: 'handyman',
    tile: 'blue',
    about: 'Electricians, plumbers, tutors and more',
  },
  {
    key: 'businesses',
    path: '/businesses',
    label: 'Businesses',
    icon: 'storefront',
    tile: 'green',
    about: 'Shops and businesses around town',
  },
];

/** What Events & Promotions holds. The keys are also the API's, in search results and on promotions. */
export const PROMOTION_KINDS = [
  {
    key: 'events',
    path: '/events',
    label: 'Events',
    icon: 'celebration',
    tile: 'amber',
    about: 'Festivals, college and cultural events',
    create: 'Post an Event',
  },
  {
    key: 'offers',
    path: '/offers',
    label: 'Offers',
    icon: 'sell',
    tile: 'green',
    about: 'Deals and discounts from shops in town',
    create: 'Publish an Offer',
  },
  {
    key: 'ads',
    path: '/ads',
    label: 'Advertisements',
    icon: 'campaign',
    tile: 'blue',
    about: 'What local businesses are promoting',
    create: 'Create an Advertisement',
  },
];

/** The categories inside Rentals, which search and promotions name one by one. */
const WITHIN_RENTALS = {
  bikes: { path: '/rentals?type=bike', label: 'Bikes for Rent', icon: 'two_wheeler', tile: 'green' },
  cars: { path: '/rentals?type=car', label: 'Cars for Rent', icon: 'directions_car', tile: 'green' },
};
/** What the API calls a module, as the site shows it. */
export const moduleOf = (key) =>
  [...MODULES, ...PROMOTION_KINDS].find((module) => module.key === key) ?? WITHIN_RENTALS[key];

export const TILE_CLASSES = {
  green: 'bg-tile-green text-brand-green',
  red: 'bg-tile-red text-coral-red',
  blue: 'bg-tile-blue text-brand-green',
  amber: 'bg-tile-amber text-gold-ink',
  gray: 'bg-tile-gray text-ink',
  plain: 'bg-surface text-brand-green-dark',
};
