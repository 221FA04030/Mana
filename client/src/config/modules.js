import { t } from '../i18n/t.js';

/** The platform's modules, in the shortcut-grid order of the reference design. */
export const MODULES = [
  {
    key: 'community',
    path: '/community',
    get label() {
      return t('navigation.community');
    },
    icon: 'forum_fill',
    tile: 'blue',
    get about() {
      return t('common.postsAndUpdatesFromPeople');
    },
  },
  {
    key: 'marketplace',
    path: '/marketplace',
    get label() {
      return t('common.buyAndSell');
    },
    icon: 'sell',
    tile: 'green',
    get about() {
      return t('options.secondHandThingsFromPeople');
    },
  },
  {
    key: 'rentals',
    path: '/rentals',
    get label() {
      return t('common.rentals');
    },
    icon: 'car_rental',
    tile: 'green',
    get about() {
      return t('options.bikesAndCarsByThe');
    },
  },
  {
    key: 'houses',
    path: '/houses',
    get label() {
      return t('common.houseRentals');
    },
    icon: 'home_work',
    tile: 'red',
    get about() {
      return t('options.housesFlatsRoomsAndHostels');
    },
  },
  {
    key: 'streetfood',
    path: '/street-food',
    get label() {
      return t('common.streetFood');
    },
    icon: 'ramen_dining',
    tile: 'red',
    get about() {
      return t('options.punuguluChaatAndLocalFavourites');
    },
  },
  {
    key: 'restaurants',
    path: '/restaurants',
    get label() {
      return t('common.restaurants');
    },
    icon: 'restaurant',
    tile: 'red',
    get about() {
      return t('options.restaurantsTiffinCentresAndBakeries');
    },
  },
  {
    key: 'promotions',
    path: '/promotions',
    get label() {
      return t('common.eventsAndPromotions');
    },
    icon: 'celebration',
    tile: 'amber',
    get about() {
      return t('options.eventsOffersAndAdvertisements');
    },
  },
  {
    key: 'hotels',
    path: '/hotels',
    get label() {
      return t('common.hotels');
    },
    icon: 'hotel',
    tile: 'blue',
    get about() {
      return t('options.hotelsLodgesAndGuestHouses');
    },
  },
  {
    key: 'services',
    path: '/services',
    get label() {
      return t('common.services');
    },
    icon: 'handyman',
    tile: 'blue',
    get about() {
      return t('options.electriciansPlumbersTutorsAndMore');
    },
  },
  {
    key: 'jobs',
    path: '/jobs',
    get label() {
      return t('common.jobs');
    },
    icon: 'work',
    tile: 'blue',
    get about() {
      return t('jobs.workAtShopsSchoolsAnd');
    },
  },
  {
    key: 'businesses',
    path: '/businesses',
    get label() {
      return t('common.businesses');
    },
    icon: 'storefront',
    tile: 'green',
    get about() {
      return t('common.shopsAndBusinessesAroundTown');
    },
  },
];

/** What Events & Promotions holds. The keys are also the API's, in search results and on promotions. */
export const PROMOTION_KINDS = [
  {
    key: 'events',
    path: '/events',
    get label() {
      return t('common.events');
    },
    icon: 'celebration',
    tile: 'amber',
    get about() {
      return t('common.festivalsCollegeAndCulturalEvents');
    },
    get create() {
      return t('options.postAnEvent');
    },
  },
  {
    key: 'offers',
    path: '/offers',
    get label() {
      return t('common.offers');
    },
    icon: 'sell',
    tile: 'green',
    get about() {
      return t('common.dealsAndDiscountsFromShops');
    },
    get create() {
      return t('options.publishAnOffer');
    },
  },
  {
    key: 'ads',
    path: '/ads',
    get label() {
      return t('common.advertisements');
    },
    icon: 'campaign',
    tile: 'blue',
    get about() {
      return t('common.whatLocalBusinessesArePromoting');
    },
    get create() {
      return t('options.createAnAdvertisement');
    },
  },
];

/** The categories inside Rentals, which search and promotions name one by one. */
const WITHIN_RENTALS = {
  bikes: {
    path: '/rentals?type=bike',
    get label() {
      return t('common.bikeRentals');
    },
    icon: 'two_wheeler',
    tile: 'green',
  },
  cars: {
    path: '/rentals?type=car',
    get label() {
      return t('common.carRentals');
    },
    icon: 'directions_car',
    tile: 'green',
  },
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
