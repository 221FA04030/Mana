import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContentCard, isWideCard } from '../../components/ContentCard.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { cardClass, COMPACT_GRID } from '../../components/surfaces.js';
import { usePages } from '../../lib/usePages.js';
import { KINDS } from '../review/kinds.js';
import { EventRow, JobRow, ListingRow, PlaceRow, PostRow, PromotionRow, StallRow } from './ActivityRow.jsx';
import { SignedIn } from './SignedIn.jsx';
import { t } from '../../i18n/t.js';

/** Its heart is filled, and pressing it takes the item off this list. Only what is saved is here. */
const SavedCard = ({ kind, item }) => <ContentCard kind={kind} item={item} savedIds={[item.id]} />;

const ROWS = 'flex flex-col gap-3';
const mine = (kind) => () => [[kind.list, 'mine'], `${kind.api}/mine`];

/** Each category: its card, its heading, where its items come from, and the one thing to do about it. */
const TABS = {
  posts: {
    get label() {
      return t('common.posts');
    },
    icon: 'article',
    get title() {
      return t('account.yourPosts');
    },
    list: () => [['posts', 'mine'], '/posts/mine'],
    render: (item) => <PostRow item={item} />,
    get empty() {
      return t('account.youHaventPostedYet');
    },
    get about() {
      return t('account.askAQuestionOrShare');
    },
    action: {
      to: '/community/new',
      get label() {
        return t('common.createPost');
      },
      icon: 'add',
    },
  },
  listings: {
    get label() {
      return t('account.forSale');
    },
    icon: 'sell',
    get title() {
      return t('account.itemsForSale');
    },
    list: () => [['listings', 'mine'], '/listings/mine', { group: 'sale' }],
    render: (item) => <ListingRow item={item} />,
    get empty() {
      return t('account.youArentSellingAnythingYet');
    },
    get about() {
      return t('account.someoneInTenaliMayBe');
    },
    action: {
      to: '/listings/new?type=product',
      get label() {
        return t('account.sellAnItem');
      },
      icon: 'add',
    },
  },
  rentals: {
    get label() {
      return t('common.rentals');
    },
    icon: 'car_rental',
    get title() {
      return t('account.yourRentals');
    },
    list: () => [['listings', 'mine'], '/listings/mine', { group: 'rental' }],
    render: (item) => <ListingRow item={item} />,
    get empty() {
      return t('account.youHaventListedARental');
    },
    get about() {
      return t('account.rentOutYourBikeCar');
    },
    action: {
      to: '/listings/new',
      get label() {
        return t('account.listARental');
      },
      icon: 'add',
    },
  },
  /** No `list`: ManaTenali takes no bookings, they are agreed by phone. */
  bookings: {
    get label() {
      return t('account.bookings');
    },
    icon: 'event_available',
    get title() {
      return t('account.bookings');
    },
    get empty() {
      return t('account.noBookingsHere');
    },
    get about() {
      return t('account.bikesCarsHomesAndHotels');
    },
    action: {
      to: '/rentals',
      get label() {
        return t('account.browseRentals');
      },
    },
  },
  places: {
    get label() {
      return t('common.businesses');
    },
    icon: 'storefront',
    get title() {
      return t('account.yourBusinesses');
    },
    list: mine(KINDS.place),
    render: (item) => <PlaceRow item={item} />,
    get empty() {
      return t('account.youHaventAddedABusiness');
    },
    get about() {
      return t('account.addYourShopRestaurantOr');
    },
    action: {
      to: '/places/new',
      get label() {
        return t('account.addBusiness');
      },
      icon: 'add',
    },
  },
  jobs: {
    get label() {
      return t('common.jobs');
    },
    icon: 'work',
    get title() {
      return t('jobs.myPostedJobs');
    },
    list: mine(KINDS.job),
    render: (item) => <JobRow item={item} />,
    get empty() {
      return t('jobs.youHaventPostedAJob');
    },
    get about() {
      return t('jobs.findPeopleInTenaliTo');
    },
    action: {
      to: '/jobs/new',
      get label() {
        return t('jobs.postAJob');
      },
      icon: 'add',
    },
  },
  stalls: {
    get label() {
      return t('common.streetFood');
    },
    icon: 'ramen_dining',
    get title() {
      return t('streetfood.myStreetFood');
    },
    list: mine(KINDS.stall),
    render: (item) => <StallRow item={item} />,
    get empty() {
      return t('streetfood.youHaventAddedAStall');
    },
    get about() {
      return t('streetfood.helpPeopleInTenaliFind');
    },
    action: {
      to: '/street-food/new',
      get label() {
        return t('options.addStall');
      },
      icon: 'add',
    },
  },
  promotions: {
    get label() {
      return t('common.offers');
    },
    icon: 'campaign',
    get title() {
      return t('account.yourOffers');
    },
    list: mine(KINDS.promotion),
    render: (item) => <PromotionRow item={item} />,
    get empty() {
      return t('account.youHaventPromotedAnythingYet');
    },
    get about() {
      return t('account.tellTheTownAboutA');
    },
    action: {
      to: '/promotions/new',
      get label() {
        return t('account.createOffer');
      },
      icon: 'add',
    },
  },
  events: {
    get label() {
      return t('common.events');
    },
    icon: 'celebration',
    get title() {
      return t('account.yourEvents');
    },
    list: mine(KINDS.event),
    render: (item) => <EventRow item={item} />,
    get empty() {
      return t('account.youHaventAddedAnEvent');
    },
    get about() {
      return t('common.invitePeopleToAFestival');
    },
    action: {
      to: '/events/new',
      get label() {
        return t('common.addEvent');
      },
      icon: 'add',
    },
  },
  saved: {
    get label() {
      return t('common.saved');
    },
    icon: 'bookmark',
    get title() {
      return t('account.savedItems');
    },
    list: () => [['saved'], '/saved'],
    className: COMPACT_GRID,
    isWide: ({ kind, card }) => isWideCard(kind, card),
    render: ({ kind, card }) => <SavedCard kind={kind} item={card} />,
    get empty() {
      return t('account.nothingSavedYet');
    },
    get about() {
      return t('account.saveThingsYouLikeAnd');
    },
    action: {
      to: '/explore',
      get label() {
        return t('common.exploreTenali');
      },
    },
  },
};

const categoryClass = (isOn) =>
  `flex h-20 w-20 flex-col items-center justify-center gap-1.5 rounded-card border text-small font-bold shadow-card transition-colors ${isOn ? 'border-brand-green bg-brand-green text-on-color' : 'border-border bg-surface text-ink hover:border-border-strong'}`;

/** Every category in one sideways row, with the chosen one in sight. */
function Categories({ current }) {
  const row = useRef(null);
  useEffect(() => {
    const chosen = row.current.querySelector('[aria-current]');
    row.current.scrollLeft = chosen.offsetLeft - (row.current.clientWidth - chosen.offsetWidth) / 2;
  }, [current]);
  return (
    <nav aria-label={t('navigation.yourActivity')}>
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
function Items({ tab }) {
  const pages = usePages(...tab.list());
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
        errorTitle={t('account.thisDidntLoad')}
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
    <SignedIn title={t('navigation.myActivity')} icon="receipt_long" reason={t('account.signInToSeeYour2')}>
      {() => (
        <>
          <Categories current={current} />
          {tab.list ? (
            <Items key={current} tab={tab} />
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
