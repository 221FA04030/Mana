import { CardLink } from '../../../components/CardLink.jsx';
import { useSwitchedOff } from '../../auth/useModules.js';
import { RentalCard } from '../../listings/RentalCard.jsx';
import { useSavedIds } from '../../listings/useSavedIds.js';
import { PlaceListCard } from '../../places/PlaceListCard.jsx';
import { BusinessCard, PostCard } from './cards.jsx';
import { EventTile, HouseTile, ProductTile } from './FeatureCards.jsx';
import { Rail, Section, TileGrid } from './Section.jsx';

const WIDE = 'w-64 md:w-72';
const ofType = (list, type) => list.filter((item) => item.type === type);
/** One from each list in turn, so both kinds are among the few that show. */
const inTurn = (a, b) =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i], b[i]])
    .flat()
    .filter(Boolean);

/** How many cards a section shows, and how they stand. The rest are under See All. */
const FOUR = { most: 4, className: 'grid-cols-2 md:grid-cols-4', skeleton: 'h-52' };
/** One row on every screen: phones swipe it, and the next card always shows. */
const ROW = {
  most: 4,
  className:
    'no-scrollbar max-md:flex max-md:snap-x max-md:snap-proximity max-md:scroll-px-4 max-md:overflow-x-auto max-md:overscroll-x-contain max-md:pb-2 max-md:*:w-38 max-md:*:shrink-0 max-md:*:snap-start md:grid-cols-4',
  skeleton: 'h-52',
};
/** One row on every screen without swiping: two on phones, four where there is room. */
const PAIR = {
  most: 4,
  className: 'grid-cols-2 md:grid-cols-4 max-md:*:nth-3:hidden max-md:*:nth-4:hidden',
  skeleton: 'h-52',
};
const TWO = { most: 2, className: 'md:grid-cols-2', skeleton: 'h-36' };
const ONE = { most: 1, className: '', skeleton: 'h-36' };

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
 * has switched all of them off. `items` picks its part of Home's one answer. A section has a `grid` of `Tile`s, or a
 * sideways row of `card`s of one `width`.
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
    icon: 'shopping_bag',
    title: 'Buy & Sell',
    about: 'New & pre-owned items from people in Tenali',
    seeAll: '/marketplace',
    items: (home) => home.marketplace,
    empty: 'Nothing for sale yet.',
    grid: ROW,
    Tile: ProductTile,
  },
  {
    id: 'sec-rentals',
    modules: ['bikes', 'cars'],
    icon: 'two_wheeler',
    title: 'Bike & Car Rentals',
    about: 'Rent bikes and cars in Tenali',
    seeAll: '/rentals',
    items: ({ rides = [] }) => {
      const free = rides.filter(({ isAvailable }) => isAvailable !== false);
      const booked = rides.filter(({ isAvailable }) => isAvailable === false);
      return [free, booked].flatMap((list) => inTurn(ofType(list, 'bike'), ofType(list, 'car')));
    },
    empty: 'No bikes or cars to rent yet.',
    grid: PAIR,
    Tile: RentalCard,
  },
  {
    id: 'sec-houses',
    modules: ['houses'],
    icon: 'home_fill',
    title: 'House Rentals',
    about: 'Find houses, flats, rooms and hostels in Tenali',
    seeAll: '/houses',
    items: (home) => home.homes,
    empty: 'No homes to rent yet.',
    grid: TWO,
    Tile: HouseTile,
  },
  {
    id: 'sec-food',
    modules: ['restaurants', 'streetfood'],
    icon: 'restaurant',
    title: 'Food & Restaurants',
    about: 'Discover restaurants, tiffins, cafés and street food',
    seeAll: '/restaurants',
    items: ({ food = [] }) => inTurn(ofType(food, 'restaurant'), ofType(food, 'street-food')),
    empty: 'No places to eat yet.',
    grid: FOUR,
    Tile: PlaceListCard,
  },
  {
    id: 'sec-events',
    modules: ['events'],
    icon: 'event',
    title: 'Events',
    about: 'Festivals, college and cultural events',
    seeAll: '/events',
    items: (home) => home.events,
    empty: 'No events coming up yet.',
    grid: ONE,
    Tile: EventTile,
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
  const savedIds = useSavedIds();
  const { id, modules, icon, title, about, seeAll, items, empty, width, card, grid, Tile } = category;
  // When Home's data did not load, What's Happening says so, once for the page.
  if (modules.every((name) => off.includes(name)) || (isError && !data)) return null;
  if (Tile) {
    return (
      <Section id={id} title={title} about={about} seeAll={seeAll} icon={icon}>
        <TileGrid items={data ? items(data) : []} isLoading={!data} empty={empty} {...grid}>
          {(item) => <Tile item={item} savedIds={savedIds} />}
        </TileGrid>
      </Section>
    );
  }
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

/** From Community to Events, each showing what is really there. `query` is Home's one request. */
export const CategorySections = ({ query }) =>
  CATEGORIES.map((category) => <CategorySection key={category.id} category={category} query={query} />);

export const LocalBusinesses = ({ query }) => <CategorySection category={LOCAL_BUSINESSES} query={query} />;
