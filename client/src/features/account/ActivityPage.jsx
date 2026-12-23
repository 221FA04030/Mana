import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContentCard, isWideCard } from '../../components/ContentCard.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { cardClass, COMPACT_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { usePages } from '../../lib/usePages.js';
import { FeedPost } from '../community/FeedPost.jsx';
import { KINDS } from '../review/kinds.js';
import { EventRow, ListingRow, PlaceRow, PromotionRow } from './ActivityRow.jsx';
import { SignedIn } from './SignedIn.jsx';

/** Its heart is filled, and pressing it takes the item off this list. Only what is saved is here. */
const SavedCard = ({ kind, item }) => <ContentCard kind={kind} item={item} savedIds={[item.id]} />;

const ROWS = 'flex flex-col gap-3';
const mine = (kind) => () => [[kind.list, 'mine'], `${kind.api}/mine`];

/** Each category: its card, its heading, where its items come from, and the one thing to do about it. */
const TABS = {
  posts: {
    label: 'Posts',
    icon: 'article',
    title: 'Your Posts',
    list: (user) => [['posts'], '/posts', { author: user.id }],
    className: WIDE_GRID,
    render: (post) => <FeedPost post={post} />,
    empty: "You haven't posted yet",
    about: 'Ask a question or share what is happening near you.',
    action: { to: '/community/new', label: 'Create Post', icon: 'add' },
  },
  listings: {
    label: 'For Sale',
    icon: 'sell',
    title: 'Items for Sale',
    list: () => [['listings', 'mine'], '/listings/mine', { group: 'sale' }],
    render: (item) => <ListingRow item={item} />,
    empty: "You aren't selling anything yet",
    about: 'Someone in Tenali may be looking for what you no longer use.',
    action: { to: '/listings/new?type=product', label: 'Sell an Item', icon: 'add' },
  },
  rentals: {
    label: 'Rentals',
    icon: 'car_rental',
    title: 'Your Rentals',
    list: () => [['listings', 'mine'], '/listings/mine', { group: 'rental' }],
    render: (item) => <ListingRow item={item} />,
    empty: "You haven't listed a rental yet",
    about: 'Rent out your bike, car or home to people in town.',
    action: { to: '/listings/new', label: 'List a Rental', icon: 'add' },
  },
  /** No `list`: ManaTenali takes no bookings, they are agreed by phone. */
  bookings: {
    label: 'Bookings',
    icon: 'event_available',
    title: 'Bookings',
    empty: 'No bookings here',
    about:
      'Bikes, cars, homes and hotels are booked by calling the owner, so ManaTenali has no record of them.',
    action: { to: '/rentals', label: 'Browse Rentals' },
  },
  places: {
    label: 'Businesses',
    icon: 'storefront',
    title: 'Your Businesses',
    list: mine(KINDS.place),
    render: (item) => <PlaceRow item={item} />,
    empty: "You haven't added a business yet",
    about: 'Add your shop, restaurant or service so people can find it.',
    action: { to: '/places/new', label: 'Add Business', icon: 'add' },
  },
  promotions: {
    label: 'Offers',
    icon: 'campaign',
    title: 'Your Offers',
    list: mine(KINDS.promotion),
    render: (item) => <PromotionRow item={item} />,
    empty: "You haven't promoted anything yet",
    about: 'Tell the town about a discount or something new.',
    action: { to: '/promotions/new', label: 'Create Offer', icon: 'add' },
  },
  events: {
    label: 'Events',
    icon: 'celebration',
    title: 'Your Events',
    list: mine(KINDS.event),
    render: (item) => <EventRow item={item} />,
    empty: "You haven't added an event yet",
    about: 'Invite people to a festival, class or get-together.',
    action: { to: '/events/new', label: 'Add Event', icon: 'add' },
  },
  saved: {
    label: 'Saved',
    icon: 'bookmark',
    title: 'Saved Items',
    list: () => [['saved'], '/saved'],
    className: COMPACT_GRID,
    isWide: ({ kind, card }) => isWideCard(kind, card),
    render: ({ kind, card }) => <SavedCard kind={kind} item={card} />,
    empty: 'Nothing saved yet',
    about: 'Save things you like and find them here later.',
    action: { to: '/explore', label: 'Explore Tenali' },
  },
};

const categoryClass = (isOn) =>
  `flex h-20 w-20 flex-col items-center justify-center gap-1.5 rounded-card border text-small font-bold shadow-card transition-colors ${isOn ? 'border-brand-green bg-brand-green text-surface' : 'border-border bg-surface text-ink hover:border-border-strong'}`;

/** Every category in one sideways row, with the chosen one in sight. */
function Categories({ current }) {
  const row = useRef(null);
  useEffect(() => {
    const chosen = row.current.querySelector('[aria-current]');
    row.current.scrollLeft = chosen.offsetLeft - (row.current.clientWidth - chosen.offsetWidth) / 2;
  }, [current]);
  return (
    <nav aria-label="Your activity">
      <ul
        ref={row}
        className="no-scrollbar relative -mx-4 flex gap-2.5 overflow-x-auto overscroll-x-contain px-4 pt-0.5 pb-2"
      >
        {Object.entries(TABS).map(([key, { label, icon }]) => {
          const isOn = key === current;
          return (
            <li key={key} className="shrink-0">
              <Link
                to={`/activity?tab=${key}`}
                replace
                aria-current={isOn ? 'page' : undefined}
                className={categoryClass(isOn)}
              >
                <Icon name={icon} size={24} className={isOn ? '' : 'text-brand-green'} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const Action = ({ action }) => (
  <Button to={action.to} className="shrink-0 whitespace-nowrap">
    {action.icon && <Icon name={action.icon} size={18} />}
    {action.label}
  </Button>
);

const Empty = ({ tab }) => (
  <div className={`flex flex-col items-center gap-2 px-6 py-8 text-center ${cardClass}`}>
    <span className="mb-1 inline-flex h-20 w-20 items-center justify-center rounded-full bg-tile-green text-brand-green">
      <Icon name={tab.icon} size={40} />
    </span>
    <p className="text-title leading-tight font-extrabold">{tab.empty}</p>
    <p className="mb-2 max-w-sm text-body text-ink-muted">{tab.about}</p>
    <Action action={tab.action} />
  </div>
);

/** The heading counts what has loaded; "20+" says there is more to show. */
function Items({ tab, user }) {
  const pages = usePages(...tab.list(user));
  const count = pages.items.length;
  return (
    <>
      <div className="flex min-h-10 items-center justify-between gap-3">
        <SectionHeading>
          {tab.title}
          {!pages.isPending && !(pages.isError && !count) && ` (${count}${pages.hasNextPage ? '+' : ''})`}
        </SectionHeading>
        {count > 0 && <Action action={tab.action} />}
      </div>
      <PagedList
        pages={pages}
        className={tab.className ?? ROWS}
        isWide={tab.isWide}
        errorTitle="This didn't load"
        empty={<Empty tab={tab} />}
      >
        {tab.render}
      </PagedList>
    </>
  );
}

export function ActivityPage() {
  const [params] = useSearchParams();
  const asked = params.get('tab') ?? '';
  const current = Object.hasOwn(TABS, asked) ? asked : 'listings';
  const tab = TABS[current];
  return (
    <SignedIn
      title="My Activity"
      icon="receipt_long"
      reason="Sign in to see your posts, listings, rentals and saved items."
    >
      {(user) => (
        <>
          <Categories current={current} />
          {tab.list ? (
            <Items key={current} tab={tab} user={user} />
          ) : (
            <>
              <SectionHeading>{tab.title}</SectionHeading>
              <Empty tab={tab} />
            </>
          )}
        </>
      )}
    </SignedIn>
  );
}
