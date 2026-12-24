import { t, withWords, words } from '../i18n/t.js';

/** What people can sell or rent out: its pages, words and extra fields. The API checks the same rules. */
const YES_NO = words({ true: 'common.yes', false: 'common.no' });
const AVAILABLE = {
  name: 'available',
  get label() {
    return t('options.availableNow');
  },
  options: YES_NO,
  kind: 'boolean',
  initial: true,
};
export const CONDITIONS = words({
  new: 'common.new',
  like_new: 'common.likeNew',
  good: 'common.good',
  fair: 'common.fair',
});
export const PRODUCT_CATEGORIES = words({
  electronics: 'options.electronics',
  mobiles: 'options.mobiles',
  appliances: 'options.appliances',
  furniture: 'options.furniture',
  vehicles: 'options.vehicles',
  fashion: 'options.clothing',
  books: 'options.books',
  sports: 'options.sports',
  kids: 'options.kids',
  other: 'options.other',
});
const CATEGORY_ICONS = {
  electronics: 'tv',
  mobiles: 'devices',
  appliances: 'kitchen',
  furniture: 'chair',
  vehicles: 'two_wheeler',
  fashion: 'checkroom',
  books: 'menu_book',
  sports: 'sports_cricket',
  kids: 'toys',
  other: 'category',
};
export const FURNISHING = words({
  furnished: 'options.furnished',
  semi: 'options.semiFurnished',
  unfurnished: 'options.unfurnished',
});
const HOUSE_KINDS = words({
  flat: 'options.flat',
  house: 'options.house',
  room: 'options.room',
  hostel: 'options.hostel',
});

/** Brand names are the same in every language. 'Other' is also what the API keeps. */
const options = (...names) =>
  withWords(Object.fromEntries(names.map((name) => [name, name])), words({ Other: 'options.other' }));
const BIKE_BRANDS = options(
  ...['Honda', 'Hero', 'TVS', 'Bajaj', 'Royal Enfield', 'Yamaha', 'Suzuki', 'KTM', 'Ather', 'Ola'],
);
const CAR_BRANDS = options(
  ...['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Toyota', 'Honda', 'Kia', 'Renault'],
);
const BIKE_KINDS = words({
  scooter: 'options.scooter',
  motorcycle: 'options.motorcycle',
  electric: 'options.electric',
  bicycle: 'options.bicycle',
});
const BIKE_ICONS = {
  scooter: 'electric_scooter',
  motorcycle: 'two_wheeler',
  electric: 'bolt',
  bicycle: 'pedal_bike',
};
const CAR_ICONS = { hatchback: 'hatchback', sedan: 'sedan', suv: 'suv', muv: 'airport_shuttle' };
const CAR_KINDS = {
  get hatchback() {
    return t('options.hatchback');
  },
  get sedan() {
    return t('options.sedan');
  },
  suv: 'SUV',
  muv: 'MUV',
};
export const FUELS = {
  get petrol() {
    return t('options.petrol');
  },
  get diesel() {
    return t('options.diesel');
  },
  cng: 'CNG',
  get electric() {
    return t('options.electric');
  },
};
export const GEARBOXES = words({ manual: 'common.manual', automatic: 'common.automatic' });
const NOT_SAID = words({ '': 'common.choose' });
/** Brand and type: filters (the type is a row of chips), and a question on the form that may be left open. */
const brandAndKind = (brands, kinds) => ({
  filters: [
    {
      name: 'brand',
      get label() {
        return t('common.brand');
      },
      options: brands,
    },
  ],
  fields: [
    {
      name: 'brand',
      get label() {
        return t('common.brand');
      },
      options: withWords(NOT_SAID, brands),
      initial: '',
    },
    {
      name: 'kind',
      get label() {
        return t('common.type');
      },
      options: withWords(NOT_SAID, kinds),
      initial: '',
    },
  ],
});
const BIKE = brandAndKind(BIKE_BRANDS, BIKE_KINDS);
const CAR = brandAndKind(CAR_BRANDS, CAR_KINDS);
const LONGER = [
  {
    name: 'pricePerHour',
    get label() {
      return t('options.rentPerHourOptional');
    },
    get fact() {
      return t('options.rentPerHour');
    },
    kind: 'number',
  },
  {
    name: 'pricePerWeek',
    get label() {
      return t('options.rentPerWeekOptional');
    },
    get fact() {
      return t('options.rentPerWeek');
    },
    kind: 'number',
  },
  {
    name: 'pricePerMonth',
    get label() {
      return t('options.rentPerMonthOptional');
    },
    get fact() {
      return t('options.rentPerMonth');
    },
    kind: 'number',
  },
].map((field) => withWords(field, { isPrice: true }));

const TERMS = {
  name: 'terms',
  get label() {
    return t('options.rentalConditionsOptional');
  },
  get hint() {
    return t('options.forExampleLicenceAndId');
  },
  isLong: true,
  maxLength: 500,
};

/**
 * `chips` is the row of choices above the list, `specs` what an item's page shows as tiles; `sorts` are the
 * orders it can be put in when it has prices.
 */
export const LISTING_TYPES = {
  product: {
    path: '/marketplace',
    get title() {
      return t('options.buyAndSellInTenali');
    },
    get about() {
      return t('options.goodFindsFromPeopleIn');
    },
    photo: 'laptop',
    get noun() {
      return t('options.products');
    },
    chips: {
      name: 'category',
      get label() {
        return t('common.categories');
      },
      options: PRODUCT_CATEGORIES,
      icons: CATEGORY_ICONS,
    },
    specs: { condition: 'verified', category: 'category' },
    get action() {
      return t('options.postAnItem');
    },
    icon: 'sell',
    tile: 'green',
    get priceLabel() {
      return t('common.price');
    },
    per: '',
    get titleHint() {
      return t('options.forExampleTeakStudyTable');
    },
    get closed() {
      return t('options.sold');
    },
    get empty() {
      return t('options.nothingForSaleHereYet');
    },
    filters: [
      {
        name: 'condition',
        get label() {
          return t('common.condition');
        },
        options: CONDITIONS,
      },
    ],
    fields: [
      {
        name: 'category',
        get label() {
          return t('common.category');
        },
        options: withWords(NOT_SAID, PRODUCT_CATEGORIES),
        initial: '',
      },
      {
        name: 'condition',
        get label() {
          return t('common.condition');
        },
        options: CONDITIONS,
        initial: 'good',
      },
    ],
  },
  bike: {
    path: '/rentals?type=bike',
    get label() {
      return t('common.bikes');
    },
    get title() {
      return t('common.bikeRentals');
    },
    get about() {
      return t('options.scootersMotorcyclesAndCyclesBy');
    },
    photo: 'motorcycle',
    get searchHint() {
      return t('options.searchBikesScooters');
    },
    get noun() {
      return t('options.bikes');
    },
    chips: {
      name: 'kind',
      get label() {
        return t('options.bikeTypes');
      },
      options: BIKE_KINDS,
      icons: BIKE_ICONS,
    },
    specs: { brand: 'sell', kind: 'two_wheeler', available: 'schedule' },
    get action() {
      return t('options.rentOutABike');
    },
    icon: 'two_wheeler',
    tile: 'green',
    get priceLabel() {
      return t('common.rentPerDay');
    },
    get per() {
      return t('common.perDay');
    },
    get titleHint() {
      return t('options.forExampleHondaActiva6g');
    },
    get closed() {
      return t('common.notAvailable');
    },
    get empty() {
      return t('options.noBikesAvailableRightNow');
    },
    filters: BIKE.filters,
    fields: [...BIKE.fields, AVAILABLE, ...LONGER, TERMS],
  },
  car: {
    path: '/rentals?type=car',
    get label() {
      return t('common.cars');
    },
    get title() {
      return t('common.carRentals');
    },
    get about() {
      return t('options.driveYourselfOrBookWith');
    },
    photo: 'car',
    get searchHint() {
      return t('options.searchCarsSuvs');
    },
    get noun() {
      return t('options.cars');
    },
    chips: {
      name: 'kind',
      get label() {
        return t('options.carTypes');
      },
      options: CAR_KINDS,
      icons: CAR_ICONS,
    },
    specs: {
      seats: 'airline_seat_recline_normal',
      kind: 'directions_car',
      driver: 'person',
      ac: 'ac_unit',
      fuel: 'local_gas_station',
      gearbox: 'auto_transmission',
      brand: 'sell',
      available: 'schedule',
    },
    get action() {
      return t('options.rentOutACar');
    },
    icon: 'directions_car',
    tile: 'green',
    get priceLabel() {
      return t('common.rentPerDay');
    },
    get per() {
      return t('common.perDay');
    },
    get titleHint() {
      return t('options.forExampleSuzukiSwift');
    },
    get closed() {
      return t('common.notAvailable');
    },
    get empty() {
      return t('options.noCarsAvailableRightNow');
    },
    filters: [
      ...CAR.filters,
      {
        name: 'minSeats',
        get label() {
          return t('common.seats');
        },
        options: words({ 4: 'options.n4OrMore', 5: 'options.n5OrMore', 7: 'options.n7OrMore' }),
      },
      {
        name: 'fuel',
        get label() {
          return t('options.fuel');
        },
        options: FUELS,
      },
      {
        name: 'gearbox',
        get label() {
          return t('options.gearbox');
        },
        options: GEARBOXES,
      },
    ],
    fields: [
      ...CAR.fields,
      AVAILABLE,
      {
        name: 'seats',
        get label() {
          return t('common.seats');
        },
        kind: 'number',
        initial: 5,
      },
      {
        name: 'fuel',
        get label() {
          return t('options.fuel');
        },
        options: withWords(NOT_SAID, FUELS),
        initial: '',
      },
      {
        name: 'gearbox',
        get label() {
          return t('options.gearbox');
        },
        options: withWords(NOT_SAID, GEARBOXES),
        initial: '',
      },
      {
        name: 'ac',
        get label() {
          return t('options.ac');
        },
        options: YES_NO,
        kind: 'boolean',
        initial: true,
      },
      {
        name: 'driver',
        get label() {
          return t('common.driving');
        },
        options: words({
          self: 'options.selfDrive',
          with_driver: 'options.withDriver',
          both: 'options.selfDriveOrWithDriver',
        }),
        initial: 'self',
      },
      ...LONGER,
      TERMS,
    ],
  },
  house: {
    path: '/houses',
    get title() {
      return t('common.houseRentals');
    },
    get about() {
      return t('options.homesStraightFromTheirOwners');
    },
    get add() {
      return t('options.postHome');
    },
    photo: 'living-room',
    get noun() {
      return t('options.homes');
    },
    get searchHint() {
      return t('options.searchHomesAreas');
    },
    chips: {
      name: 'kind',
      get label() {
        return t('options.homeTypes');
      },
      options: HOUSE_KINDS,
      icons: { flat: 'apartment', house: 'home_work', room: 'meeting_room', hostel: 'bed' },
    },
    specs: { kind: 'home_work', bedrooms: 'bed', furnishing: 'weekend', suits: 'group' },
    get action() {
      return t('options.rentOutAHome');
    },
    icon: 'home_work',
    tile: 'red',
    get priceLabel() {
      return t('options.rentPerMonth2');
    },
    get per() {
      return t('common.perMonth');
    },
    get titleHint() {
      return t('options.forExampleBright2bhkFlat');
    },
    get closed() {
      return t('options.rented');
    },
    get empty() {
      return t('options.noHomesForRentHere');
    },
    filters: [
      {
        name: 'minBedrooms',
        get label() {
          return t('common.bedrooms');
        },
        options: words({
          1: 'options.n1OrMore',
          2: 'options.n2OrMore',
          3: 'options.n3OrMore',
          4: 'options.n4OrMore',
        }),
      },
      {
        name: 'furnishing',
        get label() {
          return t('common.furnishing');
        },
        options: FURNISHING,
      },
      {
        name: 'suits',
        get label() {
          return t('options.suits');
        },
        options: words({ family: 'options.family', bachelors: 'options.bachelors' }),
      },
    ],
    fields: [
      {
        name: 'kind',
        get label() {
          return t('common.type');
        },
        options: HOUSE_KINDS,
        initial: 'flat',
      },
      {
        name: 'bedrooms',
        get label() {
          return t('options.bedroomsOptional');
        },
        kind: 'number',
      },
      {
        name: 'furnishing',
        get label() {
          return t('common.furnishing');
        },
        options: withWords(NOT_SAID, FURNISHING),
        initial: '',
      },
      {
        name: 'suits',
        get label() {
          return t('options.suits');
        },
        options: words({
          anyone: 'options.anyone',
          family: 'options.family',
          bachelors: 'options.bachelors',
        }),
        initial: 'anyone',
      },
    ],
  },
};
