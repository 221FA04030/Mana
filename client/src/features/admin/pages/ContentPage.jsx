import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { LOCALITIES } from '../../../config/localities.js';
import { canContent } from '../../../lib/access.js';
import { formatDay, formatPrice } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { SECTION } from '../nav.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, FilterBar, Loaded, Pager, StatusBadge } from '../ui/parts.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { formatNumber } from '../words.js';

const FILTERS = ['q', 'status', 'locality', 'owner', 'sort'];
const STATUSES = {
  '': 'Any status',
  live: 'Live',
  pending: 'Waiting',
  rejected: 'Needs changes',
  hidden: 'Hidden',
  ended: 'Ended or closed',
  reported: 'Reported',
};
const RENTALS = ['bikes', 'cars', 'houses'];

/** What each module's list shows between the name and the status. */
function detailsFor(module) {
  const locality = { label: 'Locality', cell: (row) => row.locality ?? '-' };
  const price = {
    label: RENTALS.includes(module) ? 'Rent' : 'Price',
    isNumber: true,
    cell: (row) => (row.price === null ? '-' : row.price === 0 ? 'Free' : formatPrice(row.price)),
  };
  if (module === 'community') {
    return [
      { label: 'Likes', isNumber: true, cell: (row) => formatNumber(row.likeCount) },
      { label: 'Comments', isNumber: true, cell: (row) => formatNumber(row.commentCount) },
    ];
  }
  if (module === 'marketplace' || module === 'houses') return [locality, price];
  if (RENTALS.includes(module)) {
    return [locality, price, { label: 'Available', cell: (row) => (row.available ? 'Yes' : 'No') }];
  }
  if (module === 'events') return [locality, { label: 'Starts', cell: (row) => formatDay(row.startsAt) }];
  if (module === 'offers') {
    return [{ label: 'Runs', cell: (row) => `${formatDay(row.startsAt)} to ${formatDay(row.endsAt)}` }];
  }
  const kind = { label: 'Kind', cell: (row) => row.category ?? '-' };
  return module === 'hotels' ? [kind, locality, { ...price, label: 'From, per night' }] : [kind, locality];
}

/** Everything in one module: found, filtered, opened and added from here. */
export function ContentPage({ module }) {
  const { user } = useMe();
  const { label, icon, noun, to } = SECTION[module];
  const [values, set] = useListQuery(FILTERS);
  const list = useAdmin(`/content/${module}`, values);
  const columns = [
    {
      label: 'Name',
      isMain: true,
      cell: (row) => <NameCell to={`${to}/${row.id}`} name={row.name} imageUrl={row.imageUrl} icon={icon} />,
    },
    { label: 'Owner', cell: (row) => row.owner.name },
    ...detailsFor(module),
    {
      label: 'Status',
      cell: (row) => (
        <span className="inline-flex flex-wrap justify-end gap-1 lg:justify-start">
          <StatusBadge status={row.status} isEnded={row.isEnded && row.status === 'approved'} />
          {row.reportCount > 0 && <Badge tone="red">{row.reportCount} reported</Badge>}
        </span>
      ),
    },
    { label: 'Added', cell: (row) => formatDay(row.createdAt) },
  ];
  const localities = Object.fromEntries(LOCALITIES.map((name, i) => (i ? [name, name] : ['', name])));
  return (
    <>
      <AdminHead
        title={label}
        about={values.owner ? 'From one person. Clear the filters to see everything.' : undefined}
      >
        {module === 'community' && (
          <Button to="/admin/moderation" variant="quiet">
            Comments
          </Button>
        )}
        {canContent(user, module, 'create') && (
          <Button to={`${to}/new`}>
            Add {/^[aeiou]/.test(noun) ? 'an' : 'a'} {noun}
          </Button>
        )}
      </AdminHead>
      <FilterBar
        values={values}
        onChange={set}
        searchLabel={`Search ${label}`}
        fields={[
          { name: 'status', label: 'Status', options: STATUSES },
          ...(module === 'offers' ? [] : [{ name: 'locality', label: 'Locality', options: localities }]),
          {
            name: 'sort',
            label: 'Order',
            options: { '': 'Newest', oldest: 'Oldest', updated: 'Last changed' },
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
                    to={`${to}/${row.id}`}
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
            <StateCard icon={icon} title="Nothing here matches this" />
          )
        }
      </Loaded>
    </>
  );
}
