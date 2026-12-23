import { Link } from 'react-router-dom';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { cardClass } from '../../components/surfaces.js';

const ARTWORK = '/images/rentals/hero.webp';

/** The top of Rentals, in place of the shared header: the way back, the title, and the scooter and car in town. */
export const RentalHero = () => (
  <header className="relative isolate -mx-4 bg-linear-to-b from-mint-top to-page pt-[env(safe-area-inset-top)] sm:mx-0 sm:overflow-hidden sm:rounded-b-panel">
    <div className="relative aspect-11/5 min-h-44 w-full sm:aspect-auto sm:h-52 md:h-60">
      <img
        src={ARTWORK}
        alt=""
        width={841}
        height={390}
        fetchPriority="high"
        className="absolute inset-0 -z-1 h-full w-full object-cover object-bottom sm:left-auto sm:w-auto sm:mask-l-from-75%"
      />
      <div className="flex flex-col items-start px-6 pt-1">
        <BackButton />
        <PageHeading>Bike &amp; Car Rentals</PageHeading>
        <p className="mt-0.5 text-small font-medium text-ink-muted">Rent reliable vehicles in Tenali</p>
      </div>
    </div>
  </header>
);

const CARDS = {
  bike: {
    title: 'Rent a Bike',
    about: 'Quick • Affordable',
    icon: 'two_wheeler',
    look: 'bg-forest-mid text-surface hover:bg-forest',
    mark: '',
    arrow: 'bg-surface text-brand-green',
  },
  car: {
    title: 'Rent a Car',
    about: 'Comfortable • Reliable',
    icon: 'hatchback',
    look: 'border border-border bg-linear-to-br from-mint-top to-mint-hero/60 text-ink hover:border-border-strong',
    mark: 'text-brand-green',
    arrow: 'bg-forest-mid text-surface',
  },
};

/** The two ways in, side by side. `linkTo(type)` is the address of each. */
export const RentCards = ({ types, linkTo }) => (
  <div className="flex gap-3">
    {types.map((type) => {
      const { title, about, icon, look, mark, arrow } = CARDS[type];
      return (
        <Link
          key={type}
          to={linkTo(type)}
          className={`flex min-w-0 flex-1 items-end justify-between gap-1 rounded-card p-3 shadow-card transition-colors ${look}`}
        >
          <span className="min-w-0">
            <Icon name={icon} size={30} className={mark} />
            <span className="block text-lead leading-tight font-extrabold">{title}</span>
            <span className="mt-0.5 block text-caption leading-tight font-medium">{about}</span>
          </span>
          <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${arrow}`}>
            <Icon name="chevron_right" size={18} />
          </span>
        </Link>
      );
    })}
  </div>
);

const SEGMENTS = {
  bike: { label: 'Bikes', icon: 'two_wheeler' },
  car: { label: 'Cars', icon: 'directions_car' },
};

/** Bikes and Cars, each with how many can be rented now. Pressing the chosen one shows both again. */
export const Availability = ({ types, current, counts, linkTo }) => (
  <nav
    aria-label="Rental categories"
    className="flex divide-x divide-border overflow-hidden rounded-full border border-border bg-surface shadow-card"
  >
    {types.map((type) => {
      const { label, icon } = SEGMENTS[type];
      const isOn = type === current;
      return (
        <Link
          key={type}
          to={linkTo(isOn ? null : type)}
          aria-current={isOn ? 'page' : undefined}
          className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-3 px-3 py-1.5 -outline-offset-4 transition-colors ${isOn ? 'bg-forest-mid text-surface' : 'text-ink hover:bg-surface-soft'}`}
        >
          <Icon name={icon} size={28} className={isOn ? '' : 'text-brand-green'} />
          <span className="min-w-0">
            <span className="block text-body leading-tight font-bold">{label}</span>{' '}
            <span
              className={`block text-small leading-tight font-semibold tabular-nums ${isOn ? '' : 'text-brand-green'}`}
            >
              {counts ? `${counts[type]} available` : '\u00a0'}
            </span>
          </span>
        </Link>
      );
    })}
  </nav>
);

/** `onClear` is there when filters are what leaves the list empty. */
export const NoVehicles = ({ onRefresh, isRefreshing, onClear }) => (
  <div className={`flex flex-col items-center gap-2 overflow-hidden px-6 pt-4 pb-6 text-center ${cardClass}`}>
    <img
      src={ARTWORK}
      alt=""
      width={841}
      height={390}
      loading="lazy"
      className="h-28 w-auto rounded-control"
    />
    <p className="text-lead font-extrabold text-ink">No vehicles found</p>
    <p className="text-small text-ink-muted">Try changing filters or check again later.</p>
    <div className="mt-1 flex flex-wrap justify-center gap-2">
      <Button onClick={onRefresh} isBusy={isRefreshing}>
        Refresh
      </Button>
      {onClear && (
        <Button onClick={onClear} variant="quiet">
          Show everything
        </Button>
      )}
    </div>
  </div>
);
