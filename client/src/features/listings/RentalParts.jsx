import { Link } from 'react-router-dom';
import leavesLeft from '../../assets/vehicles/leaves-left.webp';
import leavesRight from '../../assets/vehicles/leaves-right.webp';
import vehicles from '../../assets/vehicles/scooter-and-car.webp';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { cardClass } from '../../components/surfaces.js';
import { t } from '../../i18n/t.js';
import { VehicleArt } from './VehicleArt.jsx';

const ARTWORK = '/images/rentals/hero.webp';

/** The top of Rentals, in place of the shared header: leaves in the corners, the way back, the title, a scooter and a car. */
export const RentalHero = () => (
  <header className="relative isolate -mx-4 bg-linear-to-b from-mint-top to-page pt-[env(safe-area-inset-top)]">
    <img src={leavesLeft} alt="" width={86} height={67} className="absolute top-0 left-0 -z-1 h-10 w-auto" />
    <img
      src={leavesRight}
      alt=""
      width={87}
      height={67}
      className="absolute top-0 right-0 -z-1 h-10 w-auto"
    />
    <div className="flex items-center gap-1 px-4 pt-9">
      <BackButton />
      <div className="shrink-0">
        <PageHeading>{t('common.bikeAndCarRentals')}</PageHeading>
        <p className="text-small font-medium text-ink-muted">{t('listings.rentReliableVehiclesInTenali')}</p>
      </div>
      <img
        src={vehicles}
        alt=""
        width={280}
        height={126}
        fetchPriority="high"
        className="ml-auto h-auto max-w-64 min-w-0 flex-1 mix-blend-multiply dark:hidden"
      />
      {/* The picture is drawn on white, which only a light page can take in. */}
      <span className="ml-auto hidden sm:dark:block">
        <VehicleArt type="car" />
      </span>
    </div>
  </header>
);

/** The way to put up a vehicle of one's own, beside the search. */
export const PostVehicle = ({ to }) => (
  <Button to={to} size="sm" className="h-control shrink-0 whitespace-nowrap shadow-card sm:px-6">
    <Icon name="add" size={18} />
    {t('listings.postVehicle')}
  </Button>
);

const CATEGORIES = {
  bike: {
    get label() {
      return t('common.bikes');
    },
    icon: 'two_wheeler',
  },
  car: {
    get label() {
      return t('common.cars');
    },
    icon: 'directions_car',
  },
};

/** Bikes and Cars, side by side. Pressing the chosen one shows both again. */
export const Categories = ({ types, current, linkTo }) => (
  <nav aria-label={t('listings.rentalCategories')} className="flex gap-3">
    {types.map((type) => {
      const { label, icon } = CATEGORIES[type];
      const isOn = type === current;
      return (
        <Link
          key={type}
          to={linkTo(isOn ? null : type)}
          aria-current={isOn ? 'page' : undefined}
          className={`flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-panel border px-3 xs:gap-3 xs:px-4 text-ink shadow-card transition-colors ${isOn ? 'border-brand-green bg-tile-green' : 'border-border bg-surface hover:border-border-strong'}`}
        >
          <Icon name={icon} size={34} className="text-brand-green" />
          <span className="min-w-0 flex-1 text-title font-bold">{label}</span>
          <Icon name="chevron_right" size={18} />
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
    <p className="text-lead font-extrabold text-ink">{t('listings.noVehiclesFound')}</p>
    <p className="text-small text-ink-muted">{t('listings.tryChangingFiltersOrCheck')}</p>
    <div className="mt-1 flex flex-wrap justify-center gap-2">
      <Button onClick={onRefresh} isBusy={isRefreshing}>
        {t('listings.refresh')}
      </Button>
      {onClear && (
        <Button onClick={onClear} variant="quiet">
          {t('common.showEverything')}
        </Button>
      )}
    </div>
  </div>
);
