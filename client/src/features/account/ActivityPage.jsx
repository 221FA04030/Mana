import { Link, useSearchParams } from 'react-router-dom';
import { PagedList } from '../../components/PagedList.jsx';
import { pillButton, StateCard } from '../../components/StateCard.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { usePages } from '../../lib/usePages.js';
import { FeedPost } from '../community/FeedPost.jsx';
import { ListingCard } from '../home/components/cards.jsx';
import { PlaceCard } from '../places/PlaceCard.jsx';
import { PLACE_STATUS } from '../places/PlaceTools.jsx';
import { SignedIn } from './SignedIn.jsx';

const grid = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3';

/** An empty tab with the one thing to do about it. */
const Nothing = ({ icon, title, to, label }) => (
  <StateCard
    icon={icon}
    title={title}
    action={
      <Link to={to} className={pillButton}>
        {label}
      </Link>
    }
  />
);

function MyListings() {
  const listings = usePages(['listings', 'mine'], '/listings/mine');
  return (
    <PagedList
      pages={listings}
      className={grid}
      errorTitle="Your listings didn't load"
      empty={
        <Nothing
          icon="sell"
          title="You haven't listed anything yet"
          to="/listings/new"
          label="List something"
        />
      }
    >
      {(item) => (
        <div className="flex h-full flex-col gap-1">
          <ListingCard item={item} />
          {item.status !== 'active' && (
            <p className="px-1 text-[12px] font-bold text-ink-muted">
              {item.status === 'closed' ? LISTING_TYPES[item.type].closed : 'Hidden by a moderator'}
            </p>
          )}
        </div>
      )}
    </PagedList>
  );
}

function Saved() {
  const listings = usePages(['listings', 'saved'], '/listings/saved');
  return (
    <PagedList
      pages={listings}
      className={grid}
      errorTitle="Saved listings didn't load"
      empty={
        <Nothing icon="favorite" title="Nothing saved yet" to="/marketplace" label="Browse Buy & Sell" />
      }
    >
      {(item) => <ListingCard item={item} />}
    </PagedList>
  );
}

function MyPosts({ user }) {
  const posts = usePages(['posts'], '/posts', { author: user.id });
  return (
    <PagedList
      pages={posts}
      className="grid gap-3 md:grid-cols-2"
      errorTitle="Your posts didn't load"
      empty={<Nothing icon="forum" title="You haven't posted yet" to="/community/new" label="Create post" />}
    >
      {(post) => <FeedPost post={post} />}
    </PagedList>
  );
}

function MyPlaces() {
  const places = usePages(['places', 'mine'], '/places/mine');
  return (
    <PagedList
      pages={places}
      className={grid}
      errorTitle="Your places didn't load"
      empty={
        <Nothing
          icon="storefront"
          title="You haven't added a business yet"
          to="/places/new"
          label="Add your business"
        />
      }
    >
      {(item) => (
        <div className="flex h-full flex-col gap-1">
          <PlaceCard item={item} />
          <p className="px-1 text-[12px] font-bold text-ink-muted">{PLACE_STATUS[item.status]}</p>
        </div>
      )}
    </PagedList>
  );
}

const TABS = {
  listings: { label: 'Your listings', Tab: MyListings },
  places: { label: 'Your businesses', Tab: MyPlaces },
  saved: { label: 'Saved', Tab: Saved },
  posts: { label: 'Your posts', Tab: MyPosts },
};

export function ActivityPage() {
  const [params] = useSearchParams();
  const asked = params.get('tab') ?? '';
  const current = Object.hasOwn(TABS, asked) ? asked : 'listings';
  const { Tab } = TABS[current];
  return (
    <SignedIn
      title="Activity"
      icon="receipt_long"
      reason="Sign in to see your listings, saved items and posts."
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
                className={`rounded-full px-4 py-2 text-[13px] font-bold ${key === current ? 'bg-tile-green text-brand-green-dark' : 'bg-tile-gray'}`}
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
