import building from '../../../assets/lucide/building-2.svg?raw';
import chefHat from '../../../assets/lucide/chef-hat.svg?raw';
import users from '../../../assets/lucide/users.svg?raw';
import { CardLink } from '../../../components/CardLink.jsx';
import { useSwitchedOff } from '../../auth/useModules.js';
import { RentalCard } from '../../listings/RentalCard.jsx';
import { useSavedIds } from '../../listings/useSavedIds.js';
import { PlaceListCard } from '../../places/PlaceListCard.jsx';
import { StallCard } from '../../streetfood/StallCard.jsx';
import { BusinessCard, PostCard } from './cards.jsx';
import { EventTile, HouseTile, ProductTile } from './FeatureCards.jsx';
import { Rail, Section, TileGrid } from './Section.jsx';
import { t } from '../../../i18n/t.js';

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

/** Restaurants and street food stalls are two features that share this section. */
const FoodTile = (props) =>
  props.item.type === 'street-food' ? <StallCard {...props} /> : <PlaceListCard {...props} />;

/**
 * Home's categories, in order. `modules` are the API's names for what a section shows: it goes when an administrator
 * has switched all of them off. `items` picks its part of Home's one answer. A section has a `grid` of `Tile`s, or a
 * sideways row of `card`s of one `width`.
 */
const CATEGORIES = [
  {
    id: 'sec-community',
    modules: ['community'],
    svg: users,
    get title() {
      return t('navigation.community');
    },
    get about() {
      return t('common.postsAndUpdatesFromPeople');
    },
    seeAll: '/community',
    items: (home) => home.community,
    get empty() {
      return t('common.noPostsYet');
    },
    width: WIDE,
    card: (post) => <PostCard post={post} />,
  },
  {
    id: 'sec-street-food',
    modules: ['streetfood'],
    svg: chefHat,
    get title() {
      return t('home.streetFoodNearYou');
    },
    get about() {
      return t('home.discoverLocalStreetFood');
    },
    seeAll: '/street-food',
    items: ({ food = [] }) => ofType(food, 'street-food'),
    get empty() {
      return t('options.noStreetFoodHereYet');
    },
    width: 'w-pick',
    card: (stall, savedIds) => <StallCard item={stall} savedIds={savedIds} />,
  },
  {
    id: 'sec-marketplace',
    modules: ['marketplace'],
    icon: 'shopping_bag',
    get title() {
      return t('common.buyAndSell');
    },
    get about() {
      return t('home.newAndPreOwnedItems');
    },
    seeAll: '/marketplace',
    items: (home) => home.marketplace,
    get empty() {
      return t('home.nothingForSaleYet');
    },
    grid: ROW,
    Tile: ProductTile,
  },
  {
    id: 'sec-rentals',
    modules: ['bikes', 'cars'],
    icon: 'two_wheeler',
    get title() {
      return t('common.bikeAndCarRentals');
    },
    get about() {
      return t('home.rentBikesAndCarsIn');
    },
    seeAll: '/rentals',
    items: ({ rides = [] }) => {
      const free = rides.filter(({ isAvailable }) => isAvailable !== false);
      const booked = rides.filter(({ isAvailable }) => isAvailable === false);
      return [free, booked].flatMap((list) => inTurn(ofType(list, 'bike'), ofType(list, 'car')));
    },
    get empty() {
      return t('home.noBikesOrCarsTo');
    },
    grid: PAIR,
    Tile: RentalCard,
  },
  {
    id: 'sec-houses',
    modules: ['houses'],
    icon: 'home_fill',
    get title() {
      return t('common.houseRentals');
    },
    get about() {
      return t('home.findHousesFlatsRoomsAnd');
    },
    seeAll: '/houses',
    items: (home) => home.homes,
    get empty() {
      return t('home.noHomesToRentYet');
    },
    grid: TWO,
    Tile: HouseTile,
  },
  {
    id: 'sec-food',
    modules: ['restaurants', 'streetfood'],
    icon: 'restaurant',
    get title() {
      return t('home.foodAndRestaurants');
    },
    get about() {
      return t('home.discoverRestaurantsTiffinsCafS');
    },
    seeAll: '/restaurants',
    items: ({ food = [] }) => inTurn(ofType(food, 'restaurant'), ofType(food, 'street-food')),
    get empty() {
      return t('home.noPlacesToEatYet');
    },
    grid: FOUR,
    Tile: FoodTile,
  },
  {
    id: 'sec-events',
    modules: ['events'],
    icon: 'event',
    get title() {
      return t('common.events');
    },
    get about() {
      return t('common.festivalsCollegeAndCulturalEvents');
    },
    seeAll: '/events',
    items: (home) => home.events,
    get empty() {
      return t('common.noEventsComingUpYet');
    },
    grid: ONE,
    Tile: EventTile,
  },
];

const LOCAL_BUSINESSES = {
  id: 'sec-local',
  modules: ['businesses'],
  svg: building,
  get title() {
    return t('navigation.localBusinesses');
  },
  get about() {
    return t('common.shopsAndBusinessesAroundTown');
  },
  seeAll: '/businesses',
  items: (home) => home.businesses,
  get empty() {
    return t('home.noBusinessesYet');
  },
  width: WIDE,
  card: placeLink(BusinessCard),
};

function CategorySection({ category, query: { data, isError } }) {
  const off = useSwitchedOff();
  const savedIds = useSavedIds();
  const { id, modules, icon, svg, title, about, seeAll, items, empty, width, card, grid, Tile } = category;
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
    <Section id={id} title={title} about={about} seeAll={seeAll} svg={svg}>
      <Rail
        items={data ? items(data) : []}
        isLoading={!data}
        skeleton={`h-card-update-tall ${width}`}
        empty={empty}
      >
        {(item) => (
          <li key={item.id} className={`shrink-0 ${width}`}>
            {card(item, savedIds)}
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
