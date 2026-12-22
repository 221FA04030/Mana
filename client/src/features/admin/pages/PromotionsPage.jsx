import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { IconLinkCard } from '../../../components/CardLink.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { TypeTabs } from '../../../components/TypeTabs.jsx';
import { PROMOTION_KINDS } from '../../../config/modules.js';
import { canContent } from '../../../lib/access.js';
import { formatDay } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, FilterBar, Loaded, Pager } from '../ui/parts.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { ORDERS, StatusCell, STATUSES } from './ContentPage.jsx';

const PAGE = '/admin/promotions';
const TABS = {
  all: 'All',
  events: 'Events',
  offers: 'Offers',
  ads: 'Advertisements',
  pending: 'Pending Approval',
  featured: 'Featured',
  expired: 'Expired',
};
const addressOf = (tab) => (tab === 'all' ? PAGE : `${PAGE}?tab=${tab}`);
/** These tabs are about a status already. */
const BY_STATUS = ['pending', 'expired'];

const KIND = Object.fromEntries(PROMOTION_KINDS.map((kind) => [kind.key, kind]));
const TYPES = { events: ['Event', 'amber'], offers: ['Offer', 'green'], ads: ['Ad', 'blue'] };
const typeOf = (row) => (row.placement === 'banner' ? 'ads' : row.module);
const FORM = {
  events: '/admin/events/new',
  offers: '/admin/offers/new',
  ads: '/admin/offers/new?placement=banner',
};
const moduleFor = (type) => (type === 'events' ? 'events' : 'offers');

const COLUMNS = [
  {
    label: 'Name',
    isMain: true,
    cell: (row) => (
      <NameCell
        to={`/admin/${row.module}/${row.id}`}
        name={row.name}
        imageUrl={row.imageUrl}
        icon={KIND[typeOf(row)].icon}
      />
    ),
  },
  {
    label: 'Type',
    cell: (row) => {
      const [label, tone] = TYPES[typeOf(row)];
      return <Badge tone={tone}>{label}</Badge>;
    },
  },
  { label: 'Owner', cell: (row) => row.owner.name },
  { label: 'Runs', cell: (row) => `${formatDay(row.startsAt)} to ${formatDay(row.endsAt)}` },
  {
    label: 'Carousel',
    cell: (row) => (
      <span className="inline-flex items-center gap-2">
        {row.isFeatured && <Badge tone="green">Featured</Badge>}
        Priority {row.carouselPriority}
      </span>
    ),
  },
  { label: 'Status', cell: (row) => <StatusCell row={row} /> },
];

/** Events, offers and advertisements in one place, with what waits, what is featured and what is over. */
export function PromotionsPage() {
  const { user } = useMe();
  const [values, set] = useListQuery(['tab', 'q', 'status', 'owner', 'sort']);
  const { tab: asked, ...filters } = values;
  const tab = TABS[asked] ? asked : 'all';
  const list = useAdmin('/promotions', { ...filters, tab });
  const mayCreate = ['events', 'offers'].some((module) => canContent(user, module, 'create'));
  return (
    <>
      <AdminHead
        title="Events & Promotions"
        about={
          values.owner
            ? 'From one person. Clear the filters to see everything.'
            : 'What is approved, running and has a photo shows at the top of Home.'
        }
      >
        {mayCreate && <Button to={`${PAGE}/new`}>Create Promotion</Button>}
      </AdminHead>
      <TypeTabs
        label="Events & Promotions"
        tabs={Object.fromEntries(Object.entries(TABS).map(([key, label]) => [addressOf(key), label]))}
        current={addressOf(tab)}
      />
      <FilterBar
        values={filters}
        onChange={set}
        searchLabel="Search Events & Promotions"
        fields={[
          ...(BY_STATUS.includes(tab) ? [] : [{ name: 'status', label: 'Status', options: STATUSES }]),
          { name: 'sort', label: 'Order', options: ORDERS },
        ]}
      />
      <Loaded query={list} title="Events & Promotions">
        {(data, { meta }) =>
          data.length ? (
            <>
              <DataTable
                label={TABS[tab]}
                columns={COLUMNS}
                rows={data}
                actions={(row) => (
                  <Button
                    to={`/admin/${row.module}/${row.id}`}
                    size="sm"
                    variant="quiet"
                    aria-label={`Open ${row.name.slice(0, 60)}`}
                  >
                    Open
                  </Button>
                )}
              />
              <Pager meta={meta} onPage={(page) => set({ page })} />
            </>
          ) : (
            <StateCard icon="celebration" title="Nothing here matches this" />
          )
        }
      </Loaded>
    </>
  );
}

/** Which of the three to add, as far as the administrator's role allows. */
export function CreatePromotionPage() {
  const { user } = useMe();
  return (
    <>
      <AdminHead title="Create Promotion" about="It waits for approval, as what members add does." />
      <ul className="grid gap-3 sm:grid-cols-3">
        {PROMOTION_KINDS.filter(({ key }) => canContent(user, moduleFor(key), 'create')).map(
          ({ key, create, about, icon, tile }) => (
            <li key={key}>
              <IconLinkCard to={FORM[key]} icon={icon} tile={tile} label={create} about={about} />
            </li>
          ),
        )}
      </ul>
    </>
  );
}
