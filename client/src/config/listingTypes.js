/** What people can sell or rent out: its pages, words and extra fields. The API checks the same rules. */
const YES_NO = { true: 'Yes', false: 'No' };
const AVAILABLE = {
  name: 'available',
  label: 'Available now?',
  options: YES_NO,
  kind: 'boolean',
  initial: true,
};
export const CONDITIONS = { new: 'New', like_new: 'Like New', good: 'Good', fair: 'Fair' };
export const PRODUCT_CATEGORIES = {
  electronics: 'Electronics',
  mobiles: 'Mobiles',
  appliances: 'Appliances',
  furniture: 'Furniture',
  vehicles: 'Vehicles',
  fashion: 'Clothing',
  books: 'Books',
  sports: 'Sports',
  kids: 'Kids',
  other: 'Other',
};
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
export const FURNISHING = { furnished: 'Furnished', semi: 'Semi-furnished', unfurnished: 'Unfurnished' };
const HOUSE_KINDS = { flat: 'Flat', house: 'House', room: 'Room', hostel: 'Hostel' };

const options = (...names) => Object.fromEntries(names.map((name) => [name, name]));
const BIKE_BRANDS = options(
  ...['Honda', 'Hero', 'TVS', 'Bajaj', 'Royal Enfield', 'Yamaha', 'Suzuki', 'KTM', 'Ather', 'Ola', 'Other'],
);
const CAR_BRANDS = options(
  ...['Maruti Suzuki', 'Hyundai', 'Tata', 'Mahindra', 'Toyota', 'Honda', 'Kia', 'Renault', 'Other'],
);
const BIKE_KINDS = {
  scooter: 'Scooter',
  motorcycle: 'Motorcycle',
  electric: 'Electric',
  bicycle: 'Bicycle',
};
const BIKE_ICONS = {
  scooter: 'electric_scooter',
  motorcycle: 'two_wheeler',
  electric: 'bolt',
  bicycle: 'pedal_bike',
};
const CAR_ICONS = { hatchback: 'hatchback', sedan: 'sedan', suv: 'suv', muv: 'airport_shuttle' };
const CAR_KINDS = { hatchback: 'Hatchback', sedan: 'Sedan', suv: 'SUV', muv: 'MUV' };
export const FUELS = { petrol: 'Petrol', diesel: 'Diesel', cng: 'CNG', electric: 'Electric' };
export const GEARBOXES = { manual: 'Manual', automatic: 'Automatic' };
const NOT_SAID = { '': 'Choose' };
/** Brand and type: filters (the type is a row of chips), and a question on the form that may be left open. */
const brandAndKind = (brands, kinds) => ({
  filters: [{ name: 'brand', label: 'Brand', options: brands }],
  fields: [
    { name: 'brand', label: 'Brand', options: { ...NOT_SAID, ...brands }, initial: '' },
    { name: 'kind', label: 'Type', options: { ...NOT_SAID, ...kinds }, initial: '' },
  ],
});
const BIKE = brandAndKind(BIKE_BRANDS, BIKE_KINDS);
const CAR = brandAndKind(CAR_BRANDS, CAR_KINDS);
const LONGER = [
  { name: 'pricePerHour', label: 'Rent per hour, ₹ (optional)', fact: 'Rent per hour', kind: 'number' },
  { name: 'pricePerWeek', label: 'Rent per week, ₹ (optional)', fact: 'Rent per week', kind: 'number' },
  { name: 'pricePerMonth', label: 'Rent per month, ₹ (optional)', fact: 'Rent per month', kind: 'number' },
].map((field) => ({ ...field, isPrice: true }));

const TERMS = {
  name: 'terms',
  label: 'Rental conditions (optional)',
  hint: 'For example: licence and ID needed, deposit, helmets, fuel',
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
    title: 'Buy & Sell in Tenali',
    about: 'Good finds from people in town, and buyers for what you no longer use.',
    photo: 'laptop',
    noun: 'products',
    chips: { name: 'category', label: 'Categories', options: PRODUCT_CATEGORIES, icons: CATEGORY_ICONS },
    specs: { condition: 'verified', category: 'category' },
    action: 'Post an Item',
    icon: 'sell',
    tile: 'green',
    priceLabel: 'Price (₹)',
    per: '',
    titleHint: 'For example: Teak study table',
    closed: 'Sold',
    empty: 'Nothing for sale here yet',
    filters: [{ name: 'condition', label: 'Condition', options: CONDITIONS }],
    fields: [
      { name: 'category', label: 'Category', options: { ...NOT_SAID, ...PRODUCT_CATEGORIES }, initial: '' },
      { name: 'condition', label: 'Condition', options: CONDITIONS, initial: 'good' },
    ],
  },
  bike: {
    path: '/rentals?type=bike',
    label: 'Bikes',
    title: 'Bike Rentals',
    about: 'Scooters, motorcycles and cycles by the hour, day, week or month.',
    photo: 'motorcycle',
    searchHint: 'Search bikes, scooters…',
    noun: 'bikes',
    chips: { name: 'kind', label: 'Bike types', options: BIKE_KINDS, icons: BIKE_ICONS },
    specs: { brand: 'sell', kind: 'two_wheeler', available: 'schedule' },
    action: 'Rent out a bike',
    icon: 'two_wheeler',
    tile: 'green',
    priceLabel: 'Rent per day (₹)',
    per: '/day',
    titleHint: 'For example: Honda Activa 6G',
    closed: 'Not available',
    empty: 'No bikes available right now.',
    filters: BIKE.filters,
    fields: [...BIKE.fields, AVAILABLE, ...LONGER, TERMS],
  },
  car: {
    path: '/rentals?type=car',
    label: 'Cars',
    title: 'Car Rentals',
    about: 'Drive yourself or book with a driver, for a day or a month.',
    photo: 'car',
    searchHint: 'Search cars, SUVs…',
    noun: 'cars',
    chips: { name: 'kind', label: 'Car types', options: CAR_KINDS, icons: CAR_ICONS },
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
    action: 'Rent out a car',
    icon: 'directions_car',
    tile: 'green',
    priceLabel: 'Rent per day (₹)',
    per: '/day',
    titleHint: 'For example: Suzuki Swift',
    closed: 'Not available',
    empty: 'No cars available right now.',
    filters: [
      ...CAR.filters,
      { name: 'minSeats', label: 'Seats', options: { 4: '4 or more', 5: '5 or more', 7: '7 or more' } },
      { name: 'fuel', label: 'Fuel', options: FUELS },
      { name: 'gearbox', label: 'Gearbox', options: GEARBOXES },
    ],
    fields: [
      ...CAR.fields,
      AVAILABLE,
      { name: 'seats', label: 'Seats', kind: 'number', initial: 5 },
      { name: 'fuel', label: 'Fuel', options: { ...NOT_SAID, ...FUELS }, initial: '' },
      { name: 'gearbox', label: 'Gearbox', options: { ...NOT_SAID, ...GEARBOXES }, initial: '' },
      { name: 'ac', label: 'AC?', options: YES_NO, kind: 'boolean', initial: true },
      {
        name: 'driver',
        label: 'Driving',
        options: { self: 'Self-drive', with_driver: 'With driver', both: 'Self-drive or with driver' },
        initial: 'self',
      },
      ...LONGER,
      TERMS,
    ],
  },
  house: {
    path: '/houses',
    title: 'House Rentals',
    about: 'Homes straight from their owners',
    add: 'Post Home',
    photo: 'living-room',
    noun: 'homes',
    searchHint: 'Search homes, areas…',
    chips: {
      name: 'kind',
      label: 'Home types',
      options: HOUSE_KINDS,
      icons: { flat: 'apartment', house: 'home_work', room: 'meeting_room', hostel: 'bed' },
    },
    specs: { kind: 'home_work', bedrooms: 'bed', furnishing: 'weekend', suits: 'group' },
    action: 'Rent out a home',
    icon: 'home_work',
    tile: 'red',
    priceLabel: 'Rent per month (₹)',
    per: '/month',
    titleHint: 'For example: Bright 2BHK flat',
    closed: 'Rented',
    empty: 'No homes for rent here yet',
    filters: [
      {
        name: 'minBedrooms',
        label: 'Bedrooms',
        options: { 1: '1 or more', 2: '2 or more', 3: '3 or more', 4: '4 or more' },
      },
      { name: 'furnishing', label: 'Furnishing', options: FURNISHING },
      { name: 'suits', label: 'Suits', options: { family: 'Family', bachelors: 'Bachelors' } },
    ],
    fields: [
      { name: 'kind', label: 'Type', options: HOUSE_KINDS, initial: 'flat' },
      { name: 'bedrooms', label: 'Bedrooms (optional)', kind: 'number' },
      {
        name: 'furnishing',
        label: 'Furnishing',
        options: { ...NOT_SAID, ...FURNISHING },
        initial: '',
      },
      {
        name: 'suits',
        label: 'Suits',
        options: { anyone: 'Anyone', family: 'Family', bachelors: 'Bachelors' },
        initial: 'anyone',
      },
    ],
  },
};
