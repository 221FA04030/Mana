import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { EmptyNote } from '../../components/EmptyNote.jsx';
import { Facts } from '../../components/Facts.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { CARD_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { tabClass } from '../../components/TypeTabs.jsx';
import { isRental, RENTAL_TYPES } from '../../config/rentals.js';
import { apiGet } from '../../lib/api.js';
import { usePages } from '../../lib/usePages.js';
import { ListingCard } from '../home/components/cards.jsx';
import { AdminPage } from '../moderation/AdminPage.jsx';
import { STATUS } from '../review/kinds.js';

const TYPES = { '': 'All rentals', bike: RENTAL_TYPES.bike.label, car: RENTAL_TYPES.car.label };
const STATUSES = {
  '': 'Any status',
  pending: 'Pending approvals',
  approved: 'Approved',
  rejected: 'Rejected',
  hidden: 'Hidden',
};
const STATS = {
  total: 'Listings',
  available: 'Available now',
  pending: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
  hidden: 'Hidden',
};

function Stats() {
  const { data } = useQuery({
    queryKey: ['moderation', 'rental-stats'],
    queryFn: async ({ signal }) => (await apiGet('/listings/rentals/stats', { signal })).data,
    staleTime: 0,
  });
  if (!data) return null;
  return (
    <div className={WIDE_GRID}>
      {Object.entries(RENTAL_TYPES).map(([key, { label }]) => (
        <section key={key} aria-label={`${label} in numbers`} className="flex flex-col gap-2">
          <SectionHeading>{label}</SectionHeading>
          <Facts rows={Object.entries(STATS).map(([name, text]) => [text, data[key][name]])} />
        </section>
      ))}
    </div>
  );
}

/** One row of choices that keeps the other row's choice. */
const Choices = ({ label, options, current, to }) => (
  <nav aria-label={label} className="flex flex-wrap gap-2">
    {Object.entries(options).map(([key, text]) => (
      <Link
        key={key}
        to={to(key)}
        replace
        aria-current={key === current ? 'page' : undefined}
        className={tabClass(key === current)}
      >
        {text}
      </Link>
    ))}
  </nav>
);

const STATUS_OF = { active: 'approved', closed: 'approved' };

function Rentals() {
  const [params] = useSearchParams();
  const type = isRental(params.get('type')) ? params.get('type') : '';
  const asked = params.get('status') ?? '';
  const status = Object.hasOwn(STATUSES, asked) ? asked : '';
  const query = { ...(type && { type }), ...(status && { status }) };
  const rentals = usePages(['listings', 'manage'], '/listings/rentals', query, { staleTime: 0 });
  const path = (next) => {
    const search = new URLSearchParams(
      Object.entries({ type, status, ...next }).filter(([, value]) => value),
    );
    return `/rentals/manage${search.size ? `?${search}` : ''}`;
  };
  return (
    <>
      <Button to="/rentals/new" className="self-start">
        Add Rental
      </Button>
      <Stats />
      <Choices label="Category" options={TYPES} current={type} to={(key) => path({ type: key })} />
      <Choices label="Status" options={STATUSES} current={status} to={(key) => path({ status: key })} />
      <PagedList
        pages={rentals}
        className={CARD_GRID}
        errorTitle="Rentals didn't load"
        empty={<EmptyNote>No rentals here.</EmptyNote>}
      >
        {(item) => (
          <div className="flex h-full flex-col gap-1">
            <ListingCard item={item} />
            <p className="px-1 text-small font-bold text-ink-muted">
              {item.status === 'closed'
                ? 'Taken off by its owner'
                : STATUS[STATUS_OF[item.status] ?? item.status]}
            </p>
          </div>
        )}
      </PagedList>
    </>
  );
}

/** For admins: every bike and car, whatever its status. Each opens its page, where decisions are made. */
export const ManageRentalsPage = () => (
  <AdminPage title="Manage rentals">
    <Rentals />
  </AdminPage>
);
