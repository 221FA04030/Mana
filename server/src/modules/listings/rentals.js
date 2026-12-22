/** Bikes and cars for rent: one feature on the site, two listing types in the database. */
export const RENTAL_TYPES = Object.freeze(['bike', 'car']);
export const isRental = (type) => RENTAL_TYPES.includes(type);

export const BIKE_BRANDS = [
  'Honda',
  'Hero',
  'TVS',
  'Bajaj',
  'Royal Enfield',
  'Yamaha',
  'Suzuki',
  'KTM',
  'Ather',
  'Ola',
  'Other',
];
export const CAR_BRANDS = [
  'Maruti Suzuki',
  'Hyundai',
  'Tata',
  'Mahindra',
  'Toyota',
  'Honda',
  'Kia',
  'Renault',
  'Other',
];
export const BIKE_KINDS = ['scooter', 'motorcycle', 'electric', 'bicycle'];
export const CAR_KINDS = ['hatchback', 'sedan', 'suv', 'muv'];
export const FUELS = ['petrol', 'diesel', 'cng', 'electric'];
export const GEARBOXES = ['manual', 'automatic'];

/** Where the price for each length of rental is kept. Every rental has a price per day. */
export const PRICE_FOR = { hour: 'pricePerHour', day: 'price', week: 'pricePerWeek', month: 'pricePerMonth' };

/** An admin checks rentals before others see them. `closed` was approved and then taken off by its owner. */
const STATUSES_OF = {
  pending: ['pending'],
  approved: ['active', 'closed'],
  rejected: ['rejected'],
  hidden: ['hidden'],
};
export const reviewStatusOf = (status) =>
  Object.keys(STATUSES_OF).find((name) => STATUSES_OF[name].includes(status));
