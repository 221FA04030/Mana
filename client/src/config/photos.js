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
/** The camera's owner gave these to everyone: no credit is asked for, and we name the source all the same. */
const FREE = { license: 'Public domain', licenseUrl: 'https://creativecommons.org/public-domain/' };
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
  laptop: {
    alt: 'A laptop on a wooden desk',
    title: 'Desk, laptop, working, technology',
    source: commons('Desk-laptop-working-technology_(24299511976).jpg'),
    widths: [480, 960],
    ratio: 16 / 10,
    ...FREE,
  },
  motorcycle: {
    alt: 'A Royal Enfield Himalayan on a country road',
    title: 'Royal Enfield Himalayan',
    source: commons('Royal_Enfield_Himalayan_DB2K5442.jpg'),
    widths: [480, 960],
    ratio: 16 / 10,
    ...FREE,
  },
  car: {
    alt: 'A grey seven-seater car parked on a street',
    title: 'Toyota Kijang Innova',
    source: commons('Toyota_Kijang_Innova_(First_Generation).jpg'),
    widths: [480, 960],
    ratio: 16 / 10,
    ...FREE,
  },
  'living-room': {
    alt: 'A furnished living room with a sofa and bookshelves',
    title: 'Furnished living room',
    source: commons('Furnished_living_room._(Unsplash).jpg'),
    widths: [480, 960],
    ratio: 16 / 10,
    ...FREE,
  },
  'pani-puri': {
    alt: 'Pani puri and chaat at a street stall',
    title: 'Pani Puri in street',
    source: commons('Pani_Puri_in_street_r.jpg'),
    widths: [480, 960],
    ratio: 16 / 10,
    ...FREE,
  },
  'hotel-lobby': {
    alt: 'A hotel lobby with a chandelier',
    title: 'Lobby at Hotel Martinez',
    source: commons('Lobby_at_Hotel_Martinez.jpg'),
    widths: [480, 960],
    ratio: 16 / 10,
    ...FREE,
  },
};

const fileOf = (name, width, format) => files[`../assets/photos/${name}-${width}.${format}`];

/** Home's own pictures that are photographs by others (client/public/images/home). The rest were made for the site. */
export const HOME_PHOTOS = [
  {
    file: '/images/home/biryani-offer.webp',
    title: 'Hyderabadi Dum Biryani',
    by: 'Mahi Tatavarty',
    source: commons('%22Hyderabadi_Dum_Biryani%22.jpg'),
    ...BY_SA_4,
  },
  {
    file: '/images/home/theatre-news.webp',
    title: 'Empty Movie Theater Seats',
    by: 'Eden, Janine and Jim',
    source: commons('Empty_Movie_Theater_Seats_(54279616742).jpg'),
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
];

/** What an <img> needs: a srcset per format, and the size that keeps its place while it loads. */
export function photoSources(name) {
  const { widths, ratio } = PHOTOS[name];
  /** The newer photographs are kept in one format only. */
  const srcSet = (format) =>
    fileOf(name, widths[0], format) && widths.map((w) => `${fileOf(name, w, format)} ${w}w`).join(', ');
  const largest = widths.at(-1);
  return {
    avif: srcSet('avif'),
    webp: srcSet('webp'),
    src: fileOf(name, widths[1], 'webp'),
    width: largest,
    height: Math.round(largest / ratio),
  };
}
