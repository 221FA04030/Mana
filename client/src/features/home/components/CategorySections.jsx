import { CardLink } from '../../../components/CardLink.jsx';
import { useSwitchedOff } from '../../auth/useModules.js';
import { BusinessCard, EventCard, FoodCard, ListingCard, PostCard } from './cards.jsx';
import { Rail, Section } from './Section.jsx';

const NARROW = 'w-44 md:w-56';
const WIDE = 'w-64 md:w-72';
const ofType = (list, type) => list.filter((item) => item.type === type);
const listing = (item) => <ListingCard item={item} />;
const placeLink = (Card) =>
  function placeCard(item) {
    return (
      <CardLink to={`/places/${item.id}`}>
        <Card item={item} />
      </CardLink>
    );
  };

/**
 * Home's categories, in order. `modules` are the API's names for what a section shows: it goes when an administrator
 * has switched all of them off. `items` picks its part of Home's one answer.
 */
const CATEGORIES = [
  {
    id: 'sec-community',
    modules: ['community'],
    title: 'Community',
    about: 'Posts and updates from people nearby',
    seeAll: '/community',
    items: (home) => home.community,
    empty: 'No posts yet.',
    width: WIDE,
    card: (post) => <PostCard post={post} />,
  },
  {
    id: 'sec-marketplace',
    modules: ['marketplace'],
    title: 'Buy & Sell',
    about: 'Second-hand things from people in town',
    seeAll: '/marketplace',
    items: (home) => home.marketplace,
    empty: 'Nothing for sale yet.',
    width: NARROW,
    card: listing,
  },
  {
    id: 'sec-bikes',
    modules: ['bikes'],
    title: 'Bike Rentals',
    about: 'Bikes and scooters by the hour or day',
    seeAll: '/rentals?type=bike',
    items: (home) => ofType(home.rides, 'bike'),
    empty: 'No bikes to rent yet.',
    width: NARROW,
    card: listing,
  },
  {
    id: 'sec-cars',
    modules: ['cars'],
    title: 'Car Rentals',
    about: 'Self-drive or with a driver',
    seeAll: '/rentals?type=car',
    items: (home) => ofType(home.rides, 'car'),
    empty: 'No cars to rent yet.',
    width: NARROW,
    card: listing,
  },
  {
    id: 'sec-houses',
    modules: ['houses'],
    title: 'House Rentals',
    about: 'Houses, flats, rooms and hostels',
    seeAll: '/houses',
    items: (home) => home.homes,
    empty: 'No homes to rent yet.',
    width: WIDE,
    card: listing,
  },
  {
    id: 'sec-food',
    modules: ['restaurants', 'streetfood'],
    title: 'Food & Restaurants',
    about: 'Restaurants, tiffin centres and street food',
    seeAll: '/restaurants',
    items: (home) => [...ofType(home.food, 'restaurant'), ...ofType(home.food, 'street-food')],
    empty: 'No places to eat yet.',
    width: WIDE,
    card: placeLink(({ item }) => <FoodCard item={item} isWide />),
  },
  {
    id: 'sec-events',
    modules: ['events'],
    title: 'Events',
    about: 'Festivals, college and cultural events',
    seeAll: '/events',
    items: (home) => home.events,
    empty: 'No events coming up yet.',
    width: WIDE,
    card: (item) => <EventCard item={item} />,
  },
];

const LOCAL_BUSINESSES = {
  id: 'sec-local',
  modules: ['businesses'],
  title: 'Local Businesses',
  about: 'Shops and businesses around town',
  seeAll: '/businesses',
  items: (home) => home.businesses,
  empty: 'No businesses yet.',
  width: WIDE,
  card: placeLink(BusinessCard),
};

function CategorySection({ category, query: { data, isError } }) {
  const off = useSwitchedOff();
  const { id, modules, title, about, seeAll, items, empty, width, card } = category;
  // When Home's data did not load, What's Happening says so, once for the page.
  if (modules.every((name) => off.includes(name)) || (isError && !data)) return null;
  return (
    <Section id={id} title={title} about={about} seeAll={seeAll} isMarked>
      <Rail
        items={data ? items(data) : []}
        isLoading={!data}
        skeleton={`h-card-update-tall ${width}`}
        empty={empty}
      >
        {(item) => (
          <li key={item.id} className={`shrink-0 ${width}`}>
            {card(item)}
          </li>
        )}
      </Rail>
    </Section>
  );
}

/** From Community to Events, each a sideways row of what is really there. `query` is Home's one request. */
export const CategorySections = ({ query }) =>
  CATEGORIES.map((category) => <CategorySection key={category.id} category={category} query={query} />);

export const LocalBusinesses = ({ query }) => <CategorySection category={LOCAL_BUSINESSES} query={query} />;
