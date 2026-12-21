import { events } from '../events/events.service.js';
import { getListing } from '../listings/listings.service.js';
import { places } from '../places/places.service.js';
import { getPost } from '../posts/posts.service.js';
import { promotions } from '../promotions/promotions.service.js';

const VISITOR = null;
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const day = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });
const joined = (...parts) => parts.filter(Boolean).join(' · ');
const photosOf = (item) => item.photos.map(({ url }) => url);

const addressOf = ({ address, locality }) => ({
  '@type': 'PostalAddress',
  streetAddress: [address, locality].filter(Boolean).join(', '),
  addressLocality: 'Tenali',
  addressRegion: 'Andhra Pradesh',
  addressCountry: 'IN',
});
const offerOf = (price) => ({ '@type': 'Offer', price, priceCurrency: 'INR' });

const PER = { bike: ' per day', car: ' per day', house: ' per month' };

function listingPage(item) {
  const page = {
    title: item.title,
    description: joined(rupees.format(item.price) + (PER[item.type] ?? ''), item.locality, item.description),
  };
  if (item.type !== 'product') return page;
  const condition = item.details.condition === 'new' ? 'NewCondition' : 'UsedCondition';
  const data = {
    '@type': 'Product',
    name: item.title,
    description: item.description || undefined,
    image: photosOf(item),
    offers: { ...offerOf(item.price), itemCondition: `https://schema.org/${condition}` },
  };
  return { ...page, data };
}

const PLACE_KINDS = { 'street-food': 'FoodEstablishment', restaurant: 'Restaurant', hotel: 'Hotel' };

const placePage = (item) => ({
  title: item.name,
  description: joined(item.category, item.address ?? item.locality, item.description ?? item.knownFor),
  data: {
    '@type': PLACE_KINDS[item.type] ?? 'LocalBusiness',
    name: item.name,
    description: item.description ?? undefined,
    image: photosOf(item),
    telephone: item.phone ?? undefined,
    address: addressOf(item),
  },
});

const eventPage = (item) => ({
  title: item.name,
  description: joined(day.format(item.startsAt), item.venue, item.description),
  isOver: item.endsAt <= new Date(),
  data: {
    '@type': 'Event',
    name: item.name,
    description: item.description ?? undefined,
    image: photosOf(item),
    startDate: item.startsAt,
    endDate: item.endsAt,
    location: {
      '@type': 'Place',
      name: item.venue,
      address: addressOf({ address: item.venue, locality: item.locality }),
    },
    offers: item.price === null ? undefined : offerOf(item.price),
  },
});

const offerPage = (item) => ({
  title: item.title,
  description: joined(item.sponsored && 'Sponsored', item.subtitle),
  isOver: item.endsAt <= new Date() || Boolean(item.target && !item.targetName),
});

const postPage = (item) => ({ title: `Post by ${item.author.name}`, description: item.text });

/** Loaded as a visitor, through the same code as the API: a page never tells more than the site shows. */
const LOADERS = {
  listings: async (id, config) => [await getListing(id, VISITOR, config), listingPage],
  places: async (id, config) => [await places.get(id, VISITOR, config), placePage],
  events: async (id, config) => [await events.get(id, VISITOR, config), eventPage],
  offers: async (id, config) => [await promotions.get(id, VISITOR, config), offerPage],
  posts: async (id, config) => [await getPost(id, VISITOR, config), postPage],
};

/** What to say about one item's page. Throws the usual "not found" when visitors cannot see it. */
export async function describeItem({ section, id }, config) {
  // People's own pages stay out of search engines, so there is nothing to say about them.
  if (section === 'people') return { isListed: false };
  const [item, describe] = await LOADERS[section](id, config);
  const { isOver, ...page } = describe(item);
  return { ...page, image: photosOf(item)[0], isListed: !isOver };
}
