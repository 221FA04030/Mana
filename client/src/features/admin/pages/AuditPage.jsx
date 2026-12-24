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
import { t } from '../../../i18n/t.js';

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
      label: t('admin.action'),
      isMain: true,
      cell: (row) => <span className="font-bold">{actionName(row.action)}</span>,
    },
    {
      label: t('common.about'),
      cell: (row) => {
        const page = pageOf(row);
        const name = row.targetName ?? '-';
        return page && !row.action.endsWith('.delete') ? <TextLink to={page}>{name}</TextLink> : name;
      },
    },
    { label: t('admin.by'), cell: (row) => `${row.actor.name} (${roleName(roles, row.actor.role)})` },
    { label: t('admin.result'), cell: (row) => <StatusBadge status={row.result} words={RESULTS} /> },
    {
      label: t('common.details'),
      cell: (row) => <span className="break-words">{detailOf(row) || '-'}</span>,
    },
    { label: t('common.when'), cell: (row) => formatMoment(row.at) },
  ];
  return (
    <>
      <AdminHead title={t('admin.auditLogs')} about={t('admin.whatAdministratorsDidEntriesCan')}>
        {can(user, 'audit.export') && <DownloadButton path="/admin/audit/export" query={filters} />}
      </AdminHead>
      <FilterBar
        values={values}
        onChange={set}
        searchLabel={t('admin.searchTheLog')}
        fields={[
          { name: 'group', label: t('common.about'), options: AUDIT_GROUPS },
          {
            name: 'result',
            label: t('admin.result'),
            options: {
              '': t('common.any'),
              success: t('admin.done'),
              denied: t('admin.refused'),
              failed: t('admin.failed'),
            },
          },
          { name: 'from', label: t('common.from2'), type: 'date' },
          { name: 'to', label: t('admin.to'), type: 'date' },
        ]}
      />
      <Loaded query={query} title={t('admin.theLog')}>
        {(data, { meta }) => (
          <>
            {data.length ? (
              <DataTable label={t('admin.auditLog')} columns={columns} rows={data} />
            ) : (
              <StateCard icon="history" title={t('admin.nothingInTheLogMatches')} />
            )}
            <Pager meta={{ ...meta, total: undefined }} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
    </>
  );
}
