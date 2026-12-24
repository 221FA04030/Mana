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
import { t, words } from '../../../i18n/t.js';

const PAGE = '/admin/promotions';
const TABS = words({
  all: 'common.all',
  events: 'common.events',
  offers: 'common.offers',
  ads: 'common.advertisements',
  pending: 'common.pendingApproval2',
  featured: 'admin.featured',
  expired: 'admin.expired',
});
const addressOf = (tab) => (tab === 'all' ? PAGE : `${PAGE}?tab=${tab}`);
/** These tabs are about a status already. */
const BY_STATUS = ['pending', 'expired'];

const KIND = Object.fromEntries(PROMOTION_KINDS.map((kind) => [kind.key, kind]));
const TYPES = words({
  events: ['common.event2', 'amber'],
  offers: ['common.offer', 'green'],
  ads: ['common.ad', 'blue'],
});
const typeOf = (row) => (row.placement === 'banner' ? 'ads' : row.module);
const FORM = {
  events: '/admin/events/new',
  offers: '/admin/offers/new',
  ads: '/admin/offers/new?placement=banner',
};
const moduleFor = (type) => (type === 'events' ? 'events' : 'offers');

const COLUMNS = [
  {
    get label() {
      return t('common.name');
    },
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
    get label() {
      return t('common.type');
    },
    cell: (row) => {
      const [label, tone] = TYPES[typeOf(row)];
      return <Badge tone={tone}>{label}</Badge>;
    },
  },
  {
    get label() {
      return t('common.owner');
    },
    cell: (row) => row.owner.name,
  },
  {
    get label() {
      return t('admin.runs');
    },
    cell: (row) => t('common.fromTo', { from: formatDay(row.startsAt), to: formatDay(row.endsAt) }),
  },
  {
    get label() {
      return t('admin.carousel');
    },
    cell: (row) => (
      <span className="inline-flex items-center gap-2">
        {row.isFeatured && <Badge tone="green">{t('admin.featured')}</Badge>}
        {t('admin.priorityCarouselpriority', { carouselPriority: row.carouselPriority })}
      </span>
    ),
  },
  {
    get label() {
      return t('admin.status');
    },
    cell: (row) => <StatusCell row={row} />,
  },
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
        title={t('common.eventsAndPromotions')}
        about={values.owner ? t('admin.fromOnePersonClearThe') : t('admin.whatIsApprovedRunningAnd')}
      >
        {mayCreate && <Button to={`${PAGE}/new`}>{t('common.createPromotion')}</Button>}
      </AdminHead>
      <TypeTabs
        label={t('common.eventsAndPromotions')}
        tabs={Object.fromEntries(Object.entries(TABS).map(([key, label]) => [addressOf(key), label]))}
        current={addressOf(tab)}
      />
      <FilterBar
        values={filters}
        onChange={set}
        searchLabel={t('admin.searchEventsAndPromotions')}
        fields={[
          ...(BY_STATUS.includes(tab)
            ? []
            : [{ name: 'status', label: t('admin.status'), options: STATUSES }]),
          { name: 'sort', label: t('common.order'), options: ORDERS },
        ]}
      />
      <Loaded query={list} title={t('common.eventsAndPromotions')}>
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
                    aria-label={t('admin.openValue', { value: row.name.slice(0, 60) })}
                  >
                    {t('common.open')}
                  </Button>
                )}
              />
              <Pager meta={meta} onPage={(page) => set({ page })} />
            </>
          ) : (
            <StateCard icon="celebration" title={t('admin.nothingHereMatchesThis')} />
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
      <AdminHead title={t('common.createPromotion')} about={t('admin.itWaitsForApprovalAs')} />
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
