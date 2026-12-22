import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { usePages } from '../../lib/usePages.js';
import { ContentCard } from '../../components/ContentCard.jsx';
import { tabClass } from '../../components/TypeTabs.jsx';
import { CARD_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { FeedPost } from '../community/FeedPost.jsx';
import { EventCard, ListingCard } from '../home/components/cards.jsx';
import { PromotionCard } from '../offers/PromotionCard.jsx';
import { PlaceCard } from '../places/PlaceCard.jsx';
import { KINDS, STATUS } from '../review/kinds.js';
import { SignedIn } from './SignedIn.jsx';

/** Why others do not see a listing; one that is closed says so in its type's own word. */
const NOT_LIVE = {
  pending: 'Waiting for approval',
  rejected: 'Needs changes',
  hidden: 'Hidden by a moderator',
};

/** An empty tab with the one thing to do about it. */
const Nothing = ({ icon, title, to, label }) => (
  <StateCard icon={icon} title={title} action={<Button to={to}>{label}</Button>} />
);

/** The person's things for sale (`sale`), or their bikes, cars and homes for rent (`rental`). */
function MyListings({ group, ...nothing }) {
  const listings = usePages(['listings', 'mine'], '/listings/mine', { group });
  return (
    <PagedList
      pages={listings}
      className={CARD_GRID}
      errorTitle="Your listings didn't load"
      empty={<Nothing {...nothing} />}
    >
      {(item) => (
        <div className="flex h-full flex-col gap-1">
          <ListingCard item={item} />
          {item.status !== 'active' && (
            <p className="px-1 text-small font-bold text-ink-muted">
              {NOT_LIVE[item.status] ?? LISTING_TYPES[item.type].closed}
            </p>
          )}
        </div>
      )}
    </PagedList>
  );
}

const MySales = () => (
  <MyListings
    group="sale"
    icon="sell"
    title="You aren't selling anything yet"
    to="/listings/new?type=product"
    label="Sell an item"
  />
);
const MyRentals = () => (
  <MyListings
    group="rental"
    icon="car_rental"
    title="You haven't listed a rental yet"
    to="/listings/new"
    label="List a rental"
  />
);

/** ManaTenali takes no bookings: they are agreed by phone, so there are none to list. */
const Bookings = () => (
  <StateCard icon="event" title="No bookings here" action={<Button to="/rentals">Browse rentals</Button>}>
    Bikes, cars, homes and hotels are booked by calling the owner, so ManaTenali has no record of them.
  </StateCard>
);

function Saved() {
  const saved = usePages(['saved'], '/saved');
  return (
    <PagedList
      pages={saved}
      className={CARD_GRID}
      errorTitle="Saved items didn't load"
      empty={<Nothing icon="favorite" title="Nothing saved yet" to="/explore" label="Discover Tenali" />}
    >
      {({ kind, card }) => <ContentCard kind={kind} item={card} />}
    </PagedList>
  );
}

function MyPosts({ user }) {
  const posts = usePages(['posts'], '/posts', { author: user.id });
  return (
    <PagedList
      pages={posts}
      className={WIDE_GRID}
      errorTitle="Your posts didn't load"
      empty={<Nothing icon="forum" title="You haven't posted yet" to="/community/new" label="Create post" />}
    >
      {(post) => <FeedPost post={post} />}
    </PagedList>
  );
}

/** The person's own places, events or promotions, each with where it stands. */
function Mine({ kind, Card, ...nothing }) {
  const mine = usePages([kind.list, 'mine'], `${kind.api}/mine`);
  return (
    <PagedList
      pages={mine}
      className={CARD_GRID}
      errorTitle="This didn't load"
      empty={<Nothing {...nothing} />}
    >
      {(item) => {
        const isOver = item.endsAt && new Date(item.endsAt) <= new Date();
        return (
          <div className="flex h-full flex-col gap-1">
            <Card item={item} />
            <p className="px-1 text-small font-bold text-ink-muted">
              {isOver ? 'Ended' : STATUS[item.status]}
            </p>
          </div>
        );
      }}
    </PagedList>
  );
}

const MyPlaces = () => (
  <Mine
    kind={KINDS.place}
    Card={PlaceCard}
    icon="storefront"
    title="You haven't added a business yet"
    to="/places/new"
    label="Add your business"
  />
);
const MyEvents = () => (
  <Mine
    kind={KINDS.event}
    Card={EventCard}
    icon="celebration"
    title="You haven't added an event yet"
    to="/events/new"
    label="Add an event"
  />
);
const MyPromotions = () => (
  <Mine
    kind={KINDS.promotion}
    Card={PromotionCard}
    icon="campaign"
    title="You haven't promoted anything yet"
    to="/promotions/new"
    label="Create Promotion"
  />
);

const TABS = {
  posts: { label: 'Your posts', Tab: MyPosts },
  listings: { label: 'Items for sale', Tab: MySales },
  rentals: { label: 'Rentals', Tab: MyRentals },
  bookings: { label: 'Bookings', Tab: Bookings },
  places: { label: 'Your businesses', Tab: MyPlaces },
  events: { label: 'Your events', Tab: MyEvents },
  promotions: { label: 'Your offers and ads', Tab: MyPromotions },
  saved: { label: 'Saved', Tab: Saved },
};

export function ActivityPage() {
  const [params] = useSearchParams();
  const asked = params.get('tab') ?? '';
  const current = Object.hasOwn(TABS, asked) ? asked : 'listings';
  const { Tab } = TABS[current];
  return (
    <SignedIn
      title="My Activity"
      icon="receipt_long"
      reason="Sign in to see your posts, listings, rentals and saved items."
    >
      {(user) => (
        <>
          <nav aria-label="Your activity" className="flex flex-wrap gap-2">
            {Object.entries(TABS).map(([key, { label }]) => (
              <Link
                key={key}
                to={`/activity?tab=${key}`}
                replace
                aria-current={key === current ? 'page' : undefined}
                className={tabClass(key === current)}
              >
                {label}
              </Link>
            ))}
          </nav>
          <Tab user={user} />
        </>
      )}
    </SignedIn>
  );
}
