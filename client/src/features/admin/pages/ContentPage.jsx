import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { LOCALITIES, localityName } from '../../../config/localities.js';
import { JOB_CATEGORIES } from '../../../config/jobs.js';
import { FOOD_CATEGORIES } from '../../../config/streetFood.js';
import { can, canContent } from '../../../lib/access.js';
import { formatDay, formatPrice } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { RENTALS, SECTION } from '../nav.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, FilterBar, Loaded, Pager, Panel, StatusBadge } from '../ui/parts.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { formatNumber } from '../words.js';
import { fromServer, t, words } from '../../../i18n/t.js';

const FILTERS = ['module', 'q', 'status', 'locality', 'owner', 'sort'];
export const STATUSES = words({
  '': 'admin.anyStatus',
  live: 'common.live',
  pending: 'admin.waiting2',
  rejected: 'common.needsChanges',
  hidden: 'common.hidden',
  ended: 'admin.endedOrClosed',
  reported: 'admin.reported',
});
export const ORDERS = words({ '': 'admin.newest', oldest: 'admin.oldest', updated: 'admin.lastChanged' });
/** Rentals are all checked first, so there the words are about approval. */
const RENTAL_STATUSES = words({
  '': 'admin.anyStatus',
  pending: 'admin.pendingApprovals',
  approved: 'common.approved',
  rejected: 'common.rejected',
  hidden: 'common.hidden',
  reported: 'admin.reported',
});
const STATS = words({
  total: 'common.listings',
  available: 'common.availableNow',
  pending: 'common.pendingApproval',
  approved: 'common.approved',
  rejected: 'common.rejected',
  hidden: 'common.hidden',
});
const TYPE_OF = { bikes: 'bike', cars: 'car' };

/** Bikes and cars in numbers, whatever is filtered below. */
const RentalStats = ({ stats }) => (
  <div className="grid gap-4 md:grid-cols-2">
    {RENTALS.filter((key) => stats[TYPE_OF[key]]).map((key) => (
      <Panel key={key} title={SECTION[key].label}>
        <Facts
          rows={Object.entries(STATS).map(([name, text]) => [text, formatNumber(stats[TYPE_OF[key]][name])])}
        />
      </Panel>
    ))}
  </div>
);

/** What each module's list shows between the name and the status. */
function detailsFor(module) {
  const locality = { label: t('common.locality'), cell: (row) => localityName(row.locality) ?? '-' };
  const price = {
    label: [t('admin.rentals'), t('admin.houses')].includes(module) ? t('admin.rent') : t('admin.price'),
    isNumber: true,
    cell: (row) => (row.price === null ? '-' : row.price === 0 ? t('common.free') : formatPrice(row.price)),
  };
  if (module === 'community') {
    return [
      { label: t('common.likes2'), isNumber: true, cell: (row) => formatNumber(row.likeCount) },
      { label: t('common.comments2'), isNumber: true, cell: (row) => formatNumber(row.commentCount) },
    ];
  }
  if (module === 'marketplace' || module === 'houses') return [locality, price];
  if (module === 'rentals') {
    return [
      {
        label: t('common.category'),
        cell: (row) => (row.module === 'bikes' ? t('common.bike') : t('common.car')),
      },
      locality,
      price,
      { label: t('common.available'), cell: (row) => (row.available ? t('common.yes') : t('common.no')) },
    ];
  }
  const names = { jobs: JOB_CATEGORIES, streetfood: FOOD_CATEGORIES }[module] ?? {};
  const kind = {
    label: t('common.kind'),
    cell: (row) => names[row.category] ?? fromServer(row.category) ?? '-',
  };
  return module === 'hotels'
    ? [kind, locality, { ...price, label: t('admin.fromPerNight') }]
    : [kind, locality];
}

/** The status of a row, and how often it was reported. */
export const StatusCell = ({ row }) => (
  <span className="inline-flex flex-wrap justify-end gap-1 lg:justify-start">
    <StatusBadge status={row.status} isEnded={row.isEnded && row.status === 'approved'} />
    {row.reportCount > 0 && (
      <Badge tone="red">{t('admin.reportcountReported', { reportCount: row.reportCount })}</Badge>
    )}
  </span>
);

/** Everything in one module: found, filtered, opened and added from here. */
export function ContentPage({ module }) {
  const { user } = useMe();
  const { label, icon } = SECTION[module];
  const isRentals = module === 'rentals';
  const [values, set] = useListQuery(FILTERS);
  const list = useAdmin(isRentals ? '/rentals' : `/content/${module}`, values);
  const adds = isRentals ? RENTALS.map((key) => SECTION[key]) : [SECTION[module]];
  const parts = RENTALS.filter((key) => can(user, SECTION[key].need));
  const columns = [
    {
      label: t('common.name'),
      isMain: true,
      cell: (row) => (
        <NameCell
          to={`${SECTION[row.module].to}/${row.id}`}
          name={row.name}
          imageUrl={row.imageUrl}
          icon={icon}
        />
      ),
    },
    { label: t('common.owner'), cell: (row) => row.owner.name },
    ...detailsFor(module),
    {
      label: t('admin.status'),
      cell: (row) => <StatusCell row={row} />,
    },
    { label: t('admin.added'), cell: (row) => formatDay(row.createdAt) },
  ];
  const localities = Object.fromEntries(LOCALITIES.map((name, i) => [i ? name : '', localityName(name)]));
  return (
    <>
      <AdminHead title={label} about={values.owner ? t('admin.fromOnePersonClearThe') : undefined}>
        {module === 'community' && (
          <Button to="/admin/moderation" variant="quiet">
            {t('common.comments2')}
          </Button>
        )}
        {adds
          .filter(({ key }) => canContent(user, key, 'create'))
          .map(({ key, to, noun }) => (
            <Button key={key} to={`${to}/new`}>
              {t('admin.addArticleNoun', { article: /^[aeiou]/.test(noun) ? 'an' : 'a', noun })}
            </Button>
          ))}
      </AdminHead>
      {list.data?.meta.stats && <RentalStats stats={list.data.meta.stats} />}
      <FilterBar
        values={values}
        onChange={set}
        searchLabel={t('admin.searchLabel', { label })}
        fields={[
          ...(isRentals && parts.length > 1
            ? [
                {
                  name: 'module',
                  label: t('common.category'),
                  options: { '': t('admin.allRentals'), bikes: t('common.bikes'), cars: t('common.cars') },
                },
              ]
            : []),
          { name: 'status', label: t('admin.status'), options: isRentals ? RENTAL_STATUSES : STATUSES },
          { name: 'locality', label: t('common.locality'), options: localities },
          {
            name: 'sort',
            label: t('common.order'),
            options: ORDERS,
          },
        ]}
      />
      <Loaded query={list} title={label}>
        {(data, { meta }) =>
          data.length ? (
            <>
              <DataTable
                label={label}
                columns={columns}
                rows={data}
                actions={(row) => (
                  <Button
                    to={`${SECTION[row.module].to}/${row.id}`}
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
            <StateCard icon={icon} title={t('admin.nothingHereMatchesThis')} />
          )
        }
      </Loaded>
    </>
  );
}
