/** The optional details of demo records, by key: what the category, topic and amenity filters look at. */
const group = (value, keys) => Object.fromEntries(keys.split(' ').map((key) => [key, value]));

const CATEGORY = {
  ...group('electronics', 'tv-43 laptop-i5 dslr spec-frames'),
  ...group('mobiles', 'phone-128'),
  ...group('appliances', 'fridge-190 washing-7kg tower-fan gas-stove sewing'),
  ...group('furniture', 'teak-cot dining-set office-chair almirah sofa-3'),
  ...group('vehicles', 'old-tyres'),
  ...group('fashion', 'kanchi-saree'),
  ...group('books', 'inter-books'),
  ...group('sports', 'gear-cycle bat-willow'),
  ...group('kids', 'kids-novels sold-cycle'),
  ...group('other', 'acoustic-guitar veena-old brass-lamps'),
};
const FURNISHING = {
  ...group('furnished', 'student-room girls-hostel boys-hostel'),
  ...group('semi', 'studio-new flat-2bhk flat-lift room-single'),
  ...group('unfurnished', 'duplex house-3bhk flat-1bhk ground-floor'),
};
const BY_THE_HOUR = {
  activa: 50,
  jupiter: 50,
  splendor: 40,
  'city-cycle': 15,
  pulsar: 80,
  himalayan: 130,
  'ola-s1': 60,
};
const TERMS = {
  bike: 'Driving licence and one ID copy. ₹1,000 deposit, returned the same day. Two helmets included. Return it with the same fuel.',
  car: 'Driving licence and address proof for self-drive. ₹3,000 deposit. Fuel and tolls are extra.',
};
const FUEL = {
  ...group('petrol', 'swift i20 alto baleno'),
  ...group('diesel', 'innova xuv500'),
  ...group('cng', 'ertiga'),
  ...group('electric', 'nexon'),
};
const GEARBOX = group('automatic', 'i20 nexon');
export const listingDetails = ({ key, type }) => ({
  ...(CATEGORY[key] && { category: CATEGORY[key] }),
  ...(FURNISHING[key] && { furnishing: FURNISHING[key] }),
  ...(BY_THE_HOUR[key] && { pricePerHour: BY_THE_HOUR[key] }),
  ...(FUEL[key] && { fuel: FUEL[key], gearbox: GEARBOX[key] ?? 'manual' }),
  ...(TERMS[type] && { terms: TERMS[type] }),
});

const AMENITIES = {
  'delta-grand': ['wifi', 'ac', 'parking', 'hot_water', 'tv', 'restaurant', 'power_backup', 'lift'],
  'canal-view': ['parking', 'hot_water'],
  'chowk-residency': ['wifi', 'ac', 'hot_water', 'tv', 'lift'],
  'yatri-nivas': ['hot_water', 'parking', 'restaurant'],
  'bypass-inn': ['ac', 'parking', 'tv', 'hot_water'],
  'ladies-stay': ['wifi', 'breakfast', 'hot_water', 'power_backup'],
  'kothapet-lodge': ['hot_water'],
  'garden-suites': ['wifi', 'ac', 'parking', 'hot_water', 'tv', 'power_backup', 'lift'],
};
const PER_PERSON = {
  'nalla-punugulu': [30],
  'mirchi-point': [15, 40],
  'ganga-dosa': [35, 80],
  'idli-amma': [30, 50],
  'night-noodles': [60, 120],
  'biryani-bandi': [80, 120],
  'spice-courtyard': [300],
  'amaravathi-biryani': [180, 320],
  'annapurna-bhojanam': [130],
  'tenali-tiffins': [30, 90],
  'kaveri-tiffins': [35, 100],
  'coastal-pot': [400],
  'dragon-bowl': [225],
};
const MENU = {
  'nalla-punugulu': 'Punugulu, one plate ₹30',
  'mirchi-point': 'Mirchi bajji, one ₹15\nMirchi bajji, three ₹40',
  'idli-amma': 'Idli, four ₹30\nGhee podi idli ₹50',
  'biryani-bandi': 'Egg biryani ₹80\nChicken biryani ₹120',
  'annapurna-bhojanam': 'Full meals on a banana leaf ₹130',
};
export const placeDetails = ({ key }) => {
  const [priceFrom, priceTo] = PER_PERSON[key] ?? [];
  return {
    ...(AMENITIES[key] && { amenities: AMENITIES[key] }),
    ...(MENU[key] && { menu: MENU[key] }),
    ...(priceFrom && { priceFrom }),
    ...(priceTo && { priceTo }),
  };
};

const EVENT_CATEGORY = {
  ...group('market', 'craft-expo farmers-market food-carnival book-fair'),
  ...group('culture', 'evening-aarti-music kuchipudi open-mic pottery-day drama-night bhasha-day'),
  ...group('health', 'eye-camp yoga-morning blood-camp'),
  ...group('festival', 'new-year-night muggula-poti kite-festival freshers-fest'),
  ...group('education', 'hackathon job-mela'),
  ...group('sports', 'badminton-cup republic-run'),
  ...group('community', 'tree-drive womens-day'),
};

/** Posts are kept by their place in the list. */
const TOPIC = {
  ...group('question', '11 15'),
  ...group('update', '0 1 2 4 5 12 16 18 19'),
  ...group('help', '8 14 17 21'),
  ...group('lost_found', '6 20'),
  ...group('culture', '3 13 25'),
};

export const eventDetails = ({ key }) => (EVENT_CATEGORY[key] ? { category: EVENT_CATEGORY[key] } : {});
export const postDetails = (i) => (TOPIC[i] ? { topic: TOPIC[i] } : {});
