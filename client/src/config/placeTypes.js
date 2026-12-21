/** Places people can find or add: each type's pages, words and extra fields. The API checks the same rules. */
const ADDRESS = { name: 'address', label: 'Address', maxLength: 160 };
const PHONE = {
  name: 'phone',
  label: 'Phone number (optional)',
  type: 'tel',
  maxLength: 20,
  hint: 'Everyone can see and call this number',
};
const KNOWN_FOR = {
  name: 'knownFor',
  label: 'Known for (optional)',
  maxLength: 80,
  hint: 'For example: Punugulu',
};

export const PLACE_TYPES = {
  'street-food': {
    path: '/street-food',
    title: 'Street Food in Tenali',
    action: 'Add a food stall',
    icon: 'ramen_dining',
    tile: 'red',
    categoryHint: 'For example: Tiffins, Chaat, Bajji stall',
    empty: 'No street food here yet',
    fields: [KNOWN_FOR, ADDRESS, PHONE],
  },
  restaurant: {
    path: '/restaurants',
    title: 'Restaurants in Tenali',
    action: 'Add a restaurant',
    icon: 'restaurant',
    tile: 'red',
    categoryHint: 'For example: Andhra Dining, Bakery',
    empty: 'No restaurants here yet',
    fields: [KNOWN_FOR, ADDRESS, PHONE],
  },
  hotel: {
    path: '/hotels',
    title: 'Hotels in Tenali',
    action: 'Add a hotel',
    icon: 'hotel',
    tile: 'blue',
    categoryHint: 'For example: Hotel, Lodge, Guest house',
    empty: 'No hotels here yet',
    fields: [
      { name: 'priceFrom', label: 'Rooms from, per night (₹, optional)', type: 'number' },
      { name: 'priceTo', label: 'Up to, per night (₹, optional)', type: 'number' },
      ADDRESS,
      PHONE,
    ],
  },
  service: {
    path: '/services',
    title: 'Services in Tenali',
    action: 'Offer a service',
    icon: 'handyman',
    tile: 'blue',
    categoryHint: 'For example: Electrician, Tutor',
    empty: 'No services here yet',
    fields: [
      { ...ADDRESS, label: 'Address (optional)' },
      { ...PHONE, label: 'Phone number' },
    ],
  },
  business: {
    path: '/businesses',
    title: 'Businesses in Tenali',
    action: 'Add a business',
    icon: 'storefront',
    tile: 'green',
    categoryHint: 'For example: Textiles, Medical shop',
    empty: 'No businesses here yet',
    fields: [ADDRESS, PHONE],
  },
};
