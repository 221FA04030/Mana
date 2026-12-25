import { t, words } from '../i18n/t.js';

/** Street food: the kinds the API knows, in its own names. */
export const FOOD_CATEGORIES = words({
  pani_puri: 'streetfood.paniPuri',
  biryani: 'streetfood.biryani',
  dosa_idli: 'streetfood.dosaAndIdli',
  chaat_snacks: 'streetfood.chaatAndSnacks',
  shawarma: 'streetfood.shawarma',
  momos: 'streetfood.momos',
  tiffins: 'streetfood.tiffins',
  sweets: 'streetfood.sweets',
  ice_cream: 'streetfood.iceCream',
  juice: 'streetfood.juiceAndBeverages',
  tea_coffee: 'streetfood.teaAndCoffee',
  other: 'streetfood.otherStreetFood',
});
export const FOOD_ICONS = {
  pani_puri: 'tapas',
  biryani: 'rice_bowl',
  dosa_idli: 'breakfast_dining',
  chaat_snacks: 'lunch_dining',
  shawarma: 'kebab_dining',
  momos: 'takeout_dining',
  tiffins: 'restaurant',
  sweets: 'cake',
  ice_cream: 'icecream',
  juice: 'local_drink',
  tea_coffee: 'local_cafe',
  other: 'ramen_dining',
};
export const STALL = { icon: 'ramen_dining', tile: 'red' };
export const MOST_ITEMS = 60;

const UP_TO = [30, 50, 100, 200];
export const FOOD_FILTERS = [
  {
    name: 'maxPrice',
    get label() {
      return t('streetfood.price');
    },
    get options() {
      return Object.fromEntries(UP_TO.map((amount) => [amount, t('common.upToValue', { value: amount })]));
    },
  },
];

/** The menu as one box of text, for the admin's form: "Idli, four ₹30", one dish to a line. */
export const menuToText = (items = []) =>
  items.map(({ name, price }) => (price ? `${name} ₹${price}` : name)).join('\n');
export const textToMenu = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [, name, price] = line.match(/^(.*\S)\s*₹\s*(\d+)$/) ?? [];
      return name ? { name, price: Number(price) } : { name: line };
    });
