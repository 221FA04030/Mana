import { StateCard } from '../../../components/StateCard.jsx';
import { TextLink } from '../../../components/Button.jsx';
import { can, moduleOf } from '../../../lib/access.js';
import { useMe } from '../../auth/useAuth.js';
import { DataTable } from '../ui/DataTable.jsx';
import { DownloadButton } from '../ui/DownloadButton.jsx';
import { AdminHead, FilterBar, Loaded, Pager, StatusBadge } from '../ui/parts.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { actionName, AUDIT_GROUPS, formatMoment, RESULTS } from '../words.js';
import { roleName, useRoleNames } from './UsersPage.jsx';

const words = (value) => (Array.isArray(value) ? value.join(', ') || 'none' : String(value));
/** What changed, in one line: "from: user, to: moderator". */
const detailOf = ({ note, detail }) =>
  [note, ...Object.entries(detail ?? {}).map(([name, value]) => `${name}: ${words(value)}`)]
    .filter(Boolean)
    .join('. ');

/** Kinds with one page whatever their type; a listing or place needs its type, which the log does not keep. */
const pageOf = ({ targetKind, targetId }) => {
  if (!targetId) return null;
  if (targetKind === 'user') return `/admin/users/${targetId}`;
  const module = moduleOf(targetKind);
  return module ? `/admin/${module}/${targetId}` : null;
};

export function AuditPage() {
  const { user } = useMe();
  const roles = useRoleNames();
  const [values, set] = useListQuery(['q', 'group', 'result', 'from', 'to']);
  const query = useAdmin('/audit', values);
  const filters = { ...values, page: undefined }; // the file has every page
  const columns = [
    {
      label: 'Action',
      isMain: true,
      cell: (row) => <span className="font-bold">{actionName(row.action)}</span>,
    },
    {
      label: 'About',
      cell: (row) => {
        const page = pageOf(row);
        const name = row.targetName ?? '-';
        return page && !row.action.endsWith('.delete') ? <TextLink to={page}>{name}</TextLink> : name;
      },
    },
    { label: 'By', cell: (row) => `${row.actor.name} (${roleName(roles, row.actor.role)})` },
    { label: 'Result', cell: (row) => <StatusBadge status={row.result} words={RESULTS} /> },
    { label: 'Details', cell: (row) => <span className="break-words">{detailOf(row) || '-'}</span> },
    { label: 'When', cell: (row) => formatMoment(row.at) },
  ];
  return (
    <>
      <AdminHead
        title="Audit Logs"
        about="What administrators did. Entries can be read, never changed or removed."
      >
        {can(user, 'audit.export') && <DownloadButton path="/admin/audit/export" query={filters} />}
      </AdminHead>
      <FilterBar
        values={values}
        onChange={set}
        searchLabel="Search the log"
        fields={[
          { name: 'group', label: 'About', options: AUDIT_GROUPS },
          {
            name: 'result',
            label: 'Result',
            options: { '': 'Any', success: 'Done', denied: 'Refused', failed: 'Failed' },
          },
          { name: 'from', label: 'From', type: 'date' },
          { name: 'to', label: 'To', type: 'date' },
        ]}
      />
      <Loaded query={query} title="The log">
        {(data, { meta }) => (
          <>
            {data.length ? (
              <DataTable label="Audit log" columns={columns} rows={data} />
            ) : (
              <StateCard icon="history" title="Nothing in the log matches this" />
            )}
            <Pager meta={{ ...meta, total: undefined }} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
    </>
  );
}
