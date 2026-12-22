/**
 * Photographs that belong to the site itself: places, dishes and dance, never a particular business.
 * All are from Wikimedia Commons, cropped, resized and lightly colour-corrected. Their licences ask for
 * credit, which the /photo-credits page gives. Files are in assets/photos as <name>-<width>.avif and .webp.
 */
const files = import.meta.glob('../assets/photos/*.{avif,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const BY_SA_4 = { license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };
const BY_SA_3 = { license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/' };
const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const PHOTOS = {
  municipality: {
    alt: 'Fruit carts, autos and shoppers outside the pink Tenali Municipality building',
    title: 'Tenali Municipality',
    by: 'Vin09',
    source: commons('Tenali_Municipality.jpg'),
    widths: [640, 960, 1440, 1920],
    ratio: 16 / 10,
    ...BY_SA_4,
  },
  market: {
    alt: 'Fruit and vegetable carts in front of the Mahatma Gandhi municipal market complex in Tenali',
    title: 'Mahatma Gandhi municipal market complex',
    by: 'Vin09',
    source: commons('Mahatma_Gandhi_municipal_market_complex.jpg'),
    widths: [480, 800, 1200],
    ratio: 4 / 3,
    ...BY_SA_4,
  },
  'gandhi-chowk': {
    alt: 'Traffic passing the statues at Gandhi Chowk in Tenali',
    title: 'Gandhi Chowk in Tenali',
    by: 'Vin09',
    source: commons('Gandhi_Chowk_in_Tenali.jpg'),
    widths: [400, 800],
    ratio: 4 / 3,
    ...BY_SA_4,
  },
  'bose-road': {
    alt: 'Autos and shops along Bose Road in Tenali',
    title: 'Bose Road in Tenali',
    by: 'Vin09',
    source: commons('Bose_Road_in_Tenali.jpg'),
    widths: [400, 800],
    ratio: 16 / 9,
    ...BY_SA_4,
  },
  garelu: {
    alt: 'Hot garelu with chutney on a steel plate',
    title: 'Gaarelu',
    by: 'Radhika41',
    source: commons('Gaarelu.jpg'),
    widths: [480, 800, 1200],
    ratio: 16 / 9,
    ...BY_SA_4,
  },
  meals: {
    alt: 'An Andhra meal with rice, curries and pickle on a banana leaf',
    title: 'Andhra Combo Meal',
    by: 'Anjanadevib',
    source: commons('Andhra_Combo_Meal.JPG'),
    widths: [480, 800, 1200],
    ratio: 16 / 9,
    ...BY_SA_4,
  },
  kuchipudi: {
    alt: 'A Kuchipudi dancer in red silk performing on stage',
    title: 'Kuchipudi Dancer Sahiti Ravali performing at Bhadrachalam',
    by: 'Vivek rachuri',
    source: commons('Kuchipudi_Dancer_Sahiti_Ravali_performing_at_Bhadrachalam_02.JPG'),
    widths: [480, 800, 1200],
    ratio: 4 / 3,
    ...BY_SA_3,
  },
  'street-crowd': {
    alt: 'Shoppers around the fruit carts on a busy Tenali street',
    title: 'Tenali Municipality (detail)',
    by: 'Vin09',
    source: commons('Tenali_Municipality.jpg'),
    widths: [400, 800],
    ratio: 4 / 3,
    ...BY_SA_4,
  },
  apartments: {
    alt: 'Two blocks of flats at Poranki in Andhra Pradesh',
    title: 'Vinayaka Residency, Padmavathi Gardens, Poranki',
    by: 'JVRKPRASAD',
    source: commons('Vinayaka_Residency,_Padmavathi_Gardens,_Phase-II,_Poranki.jpg'),
    widths: [400, 800],
    ratio: 4 / 3,
    ...BY_SA_4,
  },
  tailor: {
    alt: 'A tailor at a sewing machine beside a street',
    title: 'Tailor',
    by: 'KALX999',
    source: commons('Tailor.JPG'),
    widths: [400, 800],
    ratio: 4 / 3,
    ...BY_SA_3,
  },
};

const fileOf = (name, width, format) => files[`../assets/photos/${name}-${width}.${format}`];

/** What an <img> needs: a srcset per format, and the size that keeps its place while it loads. */
export function photoSources(name) {
  const { widths, ratio } = PHOTOS[name];
  const srcSet = (format) => widths.map((w) => `${fileOf(name, w, format)} ${w}w`).join(', ');
  const largest = widths.at(-1);
  return {
    avif: srcSet('avif'),
    webp: srcSet('webp'),
    src: fileOf(name, widths[1], 'webp'),
    width: largest,
    height: Math.round(largest / ratio),
  };
}
