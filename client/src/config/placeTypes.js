import { t, withWords, words } from '../i18n/t.js';

/** Places people can find or add: each type's pages, words and extra fields. The API checks the same rules. */
const ADDRESS = {
  name: 'address',
  get label() {
    return t('options.address');
  },
  maxLength: 160,
};
const PHONE = {
  name: 'phone',
  get label() {
    return t('common.phoneNumberOptional');
  },
  type: 'tel',
  maxLength: 20,
  get hint() {
    return t('common.everyoneCanSeeAndCall');
  },
};
const KNOWN_FOR = {
  name: 'knownFor',
  get label() {
    return t('options.knownForOptional');
  },
  maxLength: 80,
  get hint() {
    return t('options.forExamplePunugulu');
  },
};

export const AMENITIES = {
  wifi: {
    get label() {
      return t('options.wiFi');
    },
    icon: 'wifi',
  },
  ac: { label: 'AC', icon: 'ac_unit' },
  parking: {
    get label() {
      return t('options.parking');
    },
    icon: 'local_parking',
  },
  hot_water: {
    get label() {
      return t('options.hotWater');
    },
    icon: 'shower',
  },
  tv: { label: 'TV', icon: 'tv' },
  restaurant: {
    get label() {
      return t('options.restaurant');
    },
    icon: 'restaurant',
  },
  breakfast: {
    get label() {
      return t('options.breakfast');
    },
    icon: 'local_cafe',
  },
  power_backup: {
    get label() {
      return t('options.powerBackup');
    },
    icon: 'bolt',
  },
  lift: {
    get label() {
      return t('options.lift');
    },
    icon: 'elevator',
  },
};
const AMENITY_NAMES = Object.defineProperties(
  {},
  Object.fromEntries(
    Object.entries(AMENITIES).map(([key, amenity]) => [
      key,
      { get: () => amenity.label, enumerable: true, configurable: true },
    ]),
  ),
);
const PER_PERSON = [
  {
    name: 'priceFrom',
    get label() {
      return t('options.costForOneFromOptional');
    },
    type: 'number',
  },
  {
    name: 'priceTo',
    get label() {
      return t('options.upToForOneOptional');
    },
    type: 'number',
  },
];
const MENU = {
  name: 'menu',
  get label() {
    return t('options.menuOptional');
  },
  get hint() {
    return t('options.oneDishToALine');
  },
  isLong: true,
  maxLength: 1500,
};

export const PLACE_TYPES = {
  'street-food': {
    path: '/street-food',
    get title() {
      return t('options.streetFoodInTenali');
    },
    get name() {
      return t('common.streetFood');
    },
    get add() {
      return t('options.addStall');
    },
    get about() {
      return t('options.punuguluChaatAndLocalFavourites');
    },
    photo: 'pani-puri',
    get noun() {
      return t('options.streetFood');
    },
    get all() {
      return t('options.allStreetFood');
    },
    get placeholder() {
      return t('options.searchFoodStalls');
    },
    get popular() {
      return t('options.popularStreetFood');
    },
    get price() {
      return t('options.forOne');
    },
    get action() {
      return t('options.addAFoodStall');
    },
    icon: 'ramen_dining',
    tile: 'red',
    get categoryHint() {
      return t('options.forExampleTiffinsChaatBajji');
    },
    get empty() {
      return t('options.noStreetFoodHereYet');
    },
    get details() {
      return t('options.foodAndPrices');
    },
    fields: [KNOWN_FOR, ...PER_PERSON, MENU, ADDRESS, PHONE],
  },
  restaurant: {
    path: '/restaurants',
    get title() {
      return t('options.restaurantsInTenali');
    },
    get name() {
      return t('common.restaurants');
    },
    get add() {
      return t('options.addPlace');
    },
    get about() {
      return t('options.mealsBiryaniTiffinsAndBakeries');
    },
    photo: 'meals',
    get noun() {
      return t('options.restaurants');
    },
    get all() {
      return t('options.allRestaurants');
    },
    get placeholder() {
      return t('options.searchRestaurantsDishes');
    },
    get popular() {
      return t('options.topRatedRestaurants');
    },
    get price() {
      return t('options.forOne');
    },
    get action() {
      return t('options.addARestaurant');
    },
    icon: 'restaurant',
    tile: 'red',
    get categoryHint() {
      return t('options.forExampleAndhraDiningBakery');
    },
    get empty() {
      return t('options.noRestaurantsHereYet');
    },
    get details() {
      return t('options.foodAndPrices');
    },
    fields: [KNOWN_FOR, ...PER_PERSON, MENU, ADDRESS, PHONE],
  },
  hotel: {
    path: '/hotels',
    get title() {
      return t('options.hotelsInTenali');
    },
    get name() {
      return t('common.hotels');
    },
    get add() {
      return t('options.addHotel');
    },
    get about() {
      return t('options.hotelsLodgesAndGuestHouses');
    },
    photo: 'hotel-lobby',
    get noun() {
      return t('options.hotels');
    },
    get all() {
      return t('options.allHotels');
    },
    get placeholder() {
      return t('options.searchHotelsLodges');
    },
    get popular() {
      return t('options.guestsLikeThese');
    },
    get price() {
      return t('common.aNight');
    },
    filters: [
      {
        name: 'amenity',
        get label() {
          return t('options.mustHave');
        },
        options: AMENITY_NAMES,
      },
    ],
    get action() {
      return t('options.addAHotel');
    },
    icon: 'hotel',
    tile: 'blue',
    get categoryHint() {
      return t('options.forExampleHotelLodgeGuest');
    },
    get empty() {
      return t('options.noHotelsHereYet');
    },
    get details() {
      return t('options.roomsAndPrices');
    },
    fields: [
      {
        name: 'priceFrom',
        get label() {
          return t('options.roomsFromPerNightOptional');
        },
        type: 'number',
      },
      {
        name: 'priceTo',
        get label() {
          return t('options.upToPerNightOptional');
        },
        type: 'number',
      },
      {
        name: 'amenities',
        get label() {
          return t('common.whatItHas');
        },
        options: AMENITY_NAMES,
        kind: 'many',
      },
      ADDRESS,
      PHONE,
    ],
  },
  service: {
    path: '/services',
    get title() {
      return t('options.servicesInTenali');
    },
    get name() {
      return t('options.localServices');
    },
    get add() {
      return t('options.addService');
    },
    get about() {
      return t('options.electriciansPlumbersTutorsAndMore');
    },
    photo: 'bose-road',
    get noun() {
      return t('options.services');
    },
    get all() {
      return t('options.allServices');
    },
    get placeholder() {
      return t('options.searchServicesEGElectrician');
    },
    /** '' is what the API does by itself. */
    sorts: words({
      '': 'options.recommended',
      rating: 'options.highestRated',
      reviews: 'options.mostReviewed',
      newest: 'options.recentlyAdded',
    }),
    filters: [
      {
        name: 'minRating',
        get label() {
          return t('options.rating');
        },
        options: words({ 4.5: 'options.n45Stars', '4.0': 'options.n40Stars', 3.5: 'options.n35Stars' }),
      },
      {
        name: 'newOnly',
        get label() {
          return t('common.show');
        },
        options: {
          get true() {
            return t('common.newProviders');
          },
        },
      },
    ],
    get action() {
      return t('options.offerAService');
    },
    icon: 'handyman',
    tile: 'blue',
    get categoryHint() {
      return t('options.forExampleElectricianTutor');
    },
    get empty() {
      return t('options.noServicesHereYet');
    },
    fields: [
      withWords(ADDRESS, {
        get label() {
          return t('common.addressOptional');
        },
      }),
      withWords(PHONE, {
        get label() {
          return t('common.phoneNumber');
        },
      }),
      {
        name: 'experienceYears',
        get label() {
          return t('options.yearsOfExperienceOptional');
        },
        type: 'number',
        mark: 'work',
        min: 0,
      },
    ],
  },
  business: {
    path: '/businesses',
    get title() {
      return t('options.businessesInTenali');
    },
    get name() {
      return t('navigation.localBusinesses');
    },
    get add() {
      return t('options.addShop');
    },
    get about() {
      return t('common.shopsAndBusinessesAroundTown');
    },
    photo: 'market',
    get noun() {
      return t('options.businesses');
    },
    get all() {
      return t('options.allBusinesses');
    },
    get placeholder() {
      return t('options.searchShopsBusinesses');
    },
    get popular() {
      return t('common.topRated');
    },
    get action() {
      return t('options.addABusiness');
    },
    icon: 'storefront',
    tile: 'green',
    get categoryHint() {
      return t('options.forExampleTextilesMedicalShop');
    },
    get empty() {
      return t('options.noBusinessesHereYet');
    },
    fields: [ADDRESS, PHONE],
  },
};
