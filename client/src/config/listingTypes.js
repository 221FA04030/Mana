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
    path: '/bikes',
    title: 'Bike Rentals',
    action: 'Rent out a bike',
    icon: 'two_wheeler',
    tile: 'green',
    priceLabel: 'Rent per day (₹)',
    per: '/day',
    titleHint: 'For example: Honda Activa 6G',
    closed: 'Not available',
    empty: 'No bikes for rent here yet',
    fields: [AVAILABLE],
  },
  car: {
    path: '/cars',
    title: 'Car Rentals',
    action: 'Rent out a car',
    icon: 'directions_car',
    tile: 'green',
    priceLabel: 'Rent per day (₹)',
    per: '/day',
    titleHint: 'For example: Suzuki Swift',
    closed: 'Not available',
    empty: 'No cars for rent here yet',
    fields: [
      AVAILABLE,
      { name: 'seats', label: 'Seats', kind: 'number', initial: 5 },
      { name: 'ac', label: 'AC?', options: YES_NO, kind: 'boolean', initial: true },
      {
        name: 'driver',
        label: 'Driving',
        options: { self: 'Self-drive', with_driver: 'With driver', both: 'Self-drive or with driver' },
        initial: 'self',
      },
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
