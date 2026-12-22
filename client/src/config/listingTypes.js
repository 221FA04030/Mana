/** What people can sell or rent out: its pages, words and extra fields. The API checks the same rules. */
const YES_NO = { true: 'Yes', false: 'No' };
const AVAILABLE = {
  name: 'available',
  label: 'Available now?',
  options: YES_NO,
  kind: 'boolean',
  initial: true,
};
const CONDITIONS = { new: 'New', like_new: 'Like New', good: 'Good', fair: 'Fair' };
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
const CAR_KINDS = { hatchback: 'Hatchback', sedan: 'Sedan', suv: 'SUV', muv: 'MUV (7 seats or more)' };
const NOT_SAID = { '': 'Choose' };
/** Brand and type: a filter, and a question on the form that may be left open. */
const brandAndKind = (brands, kinds) => ({
  filters: [
    { name: 'brand', label: 'Brand', options: brands },
    { name: 'kind', label: 'Type', options: kinds },
  ],
  fields: [
    { name: 'brand', label: 'Brand', options: { ...NOT_SAID, ...brands }, initial: '' },
    { name: 'kind', label: 'Type', options: { ...NOT_SAID, ...kinds }, initial: '' },
  ],
});
const BIKE = brandAndKind(BIKE_BRANDS, BIKE_KINDS);
const CAR = brandAndKind(CAR_BRANDS, CAR_KINDS);
const LONGER = [
  { name: 'pricePerWeek', label: 'Rent per week, ₹ (optional)', fact: 'Rent per week', kind: 'number' },
  { name: 'pricePerMonth', label: 'Rent per month, ₹ (optional)', fact: 'Rent per month', kind: 'number' },
].map((field) => ({ ...field, isPrice: true }));

export const LISTING_TYPES = {
  product: {
    path: '/marketplace',
    title: 'Buy & Sell in Tenali',
    action: 'Sell something',
    icon: 'sell',
    tile: 'green',
    priceLabel: 'Price (₹)',
    per: '',
    titleHint: 'For example: Teak study table',
    closed: 'Sold',
    empty: 'Nothing for sale here yet',
    filters: [{ name: 'condition', label: 'Condition', options: CONDITIONS }],
    fields: [{ name: 'condition', label: 'Condition', options: CONDITIONS, initial: 'good' }],
  },
  bike: {
    path: '/rentals?type=bike',
    label: 'Bikes',
    title: 'Bikes for Rent',
    action: 'Rent out a bike',
    icon: 'two_wheeler',
    tile: 'green',
    priceLabel: 'Rent per day (₹)',
    per: '/day',
    titleHint: 'For example: Honda Activa 6G',
    closed: 'Not available',
    empty: 'No bikes for rent here yet',
    filters: BIKE.filters,
    fields: [...BIKE.fields, AVAILABLE, ...LONGER],
  },
  car: {
    path: '/rentals?type=car',
    label: 'Cars',
    title: 'Cars for Rent',
    action: 'Rent out a car',
    icon: 'directions_car',
    tile: 'green',
    priceLabel: 'Rent per day (₹)',
    per: '/day',
    titleHint: 'For example: Suzuki Swift',
    closed: 'Not available',
    empty: 'No cars for rent here yet',
    filters: [
      ...CAR.filters,
      { name: 'minSeats', label: 'Seats', options: { 4: '4 or more', 5: '5 or more', 7: '7 or more' } },
    ],
    fields: [
      ...CAR.fields,
      AVAILABLE,
      { name: 'seats', label: 'Seats', kind: 'number', initial: 5 },
      { name: 'ac', label: 'AC?', options: YES_NO, kind: 'boolean', initial: true },
      {
        name: 'driver',
        label: 'Driving',
        options: { self: 'Self-drive', with_driver: 'With driver', both: 'Self-drive or with driver' },
        initial: 'self',
      },
      ...LONGER,
    ],
  },
  house: {
    path: '/houses',
    title: 'House Rentals',
    action: 'Rent out a home',
    icon: 'home_work',
    tile: 'red',
    priceLabel: 'Rent per month (₹)',
    per: '/month',
    titleHint: 'For example: Bright 2BHK flat',
    closed: 'Rented',
    empty: 'No homes for rent here yet',
    filters: [{ name: 'kind', label: 'Type', options: HOUSE_KINDS }],
    fields: [
      { name: 'kind', label: 'Type', options: HOUSE_KINDS, initial: 'flat' },
      { name: 'bedrooms', label: 'Bedrooms (optional)', kind: 'number' },
      {
        name: 'suits',
        label: 'Suits',
        options: { anyone: 'Anyone', family: 'Family', bachelors: 'Bachelors' },
        initial: 'anyone',
      },
    ],
  },
};
