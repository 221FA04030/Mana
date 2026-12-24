import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { FormError } from '../../../components/Field.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { apiSend } from '../../../lib/api.js';
import { timeAgo } from '../../../lib/format.js';
import { SECTION } from '../nav.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, ConfirmDialog, FilterBar, Loaded, MetricCard, Pager } from '../ui/parts.jsx';
import { useAdmin, useAdminAction, useListQuery } from '../useAdmin.jsx';
import { formatDuration, formatNumber } from '../words.js';
import { t, words } from '../../../i18n/t.js';
import { localityName } from '../../../config/localities.js';

const EMPTY = words({
  pending: 'admin.nothingIsWaitingForApproval',
  approved: 'admin.nothingHasBeenApprovedHere',
  rejected: 'admin.nothingIsWaitingForIts',
});

/** Approve at once, or open it to look closer. Approving names the version seen, so a later edit is not approved unseen. */
function Decide({ row, onReject }) {
  const approve = useAdminAction(
    () =>
      apiSend('POST', `/admin/content/${row.module}/${row.id}/status`, {
        step: 'approve',
        version: row.version,
      }),
    t('common.approvedSuccessfully'),
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <FormError error={approve.error} />
      <Button
        size="sm"
        isBusy={approve.isPending}
        aria-label={t('admin.approveName', { name: row.name })}
        onClick={() => approve.mutate()}
      >
        {t('common.approve')}
      </Button>
      <Button
        size="sm"
        variant="quiet"
        aria-label={t('admin.askForChangesToName', { name: row.name })}
        onClick={() => onReject(row)}
      >
        {t('admin.askForChanges')}
      </Button>
    </span>
  );
}

function Reject({ row, onClose }) {
  const reject = useAdminAction(
    (note) =>
      apiSend('POST', `/admin/content/${row.module}/${row.id}/status`, {
        step: 'reject',
        note,
        version: row.version,
      }),
    t('common.sentBackToItsOwner'),
  );
  return (
    <ConfirmDialog
      title={t('admin.sendBackName', { name: row.name })}
      confirm={t('admin.askForChanges')}
      reason={{ label: t('common.reasonForTheOwner') }}
      action={reject}
      onClose={onClose}
      onConfirm={({ reason }) => reject.mutate(reason, { onSuccess: onClose })}
    >
      <p>{t('admin.theOwnerReadsYourReason')}</p>
    </ConfirmDialog>
  );
}

export function ApprovalsPage() {
  const [values, set] = useListQuery(['status', 'module']);
  const status = values.status ?? 'pending';
  const query = useAdmin('/approvals', values);
  const [rejecting, setRejecting] = useState(null);
  const columns = [
    {
      label: t('common.name'),
      isMain: true,
      cell: (row) => (
        <NameCell
          to={`/admin/${row.module}/${row.id}`}
          name={row.name}
          about={row.about}
          imageUrl={row.imageUrl}
          icon={SECTION[row.module].icon}
        />
      ),
    },
    { label: t('admin.section'), cell: (row) => SECTION[row.module].label },
    { label: t('admin.sentBy'), cell: (row) => row.owner.name },
    { label: t('common.locality'), cell: (row) => localityName(row.locality) ?? '-' },
    status === 'pending'
      ? { label: t('admin.waitingSince'), cell: (row) => timeAgo(row.waitingSince) }
      : { label: t('admin.decided'), cell: (row) => (row.reviewedAt ? timeAgo(row.reviewedAt) : '-') },
    ...(status === 'rejected' ? [{ label: t('admin.reason'), cell: (row) => row.note ?? '-' }] : []),
  ];
  return (
    <>
      <AdminHead title={t('admin.approvalCenter')} about={t('admin.everythingThatWaitsForA')} />
      <Loaded query={query} title={t('admin.theQueue')}>
        {(data, { meta }) => {
          const { counts, modules } = meta;
          return (
            <>
              <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  [t('admin.waiting2'), 'schedule', counts.pending],
                  [t('common.approved'), 'check', counts.approved],
                  [t('common.needsChanges'), 'edit', counts.rejected],
                ].map(([label, icon, value]) => (
                  <li key={label}>
                    <MetricCard label={label} icon={icon} value={value} />
                  </li>
                ))}
                <li>
                  <div className="flex h-full flex-col gap-2 rounded-card border border-border bg-surface p-3 shadow-card">
                    <span className="text-small leading-tight font-semibold text-ink-muted">
                      {t('admin.averageReviewTime')}
                    </span>
                    <span className="text-title font-extrabold">
                      {counts.averageMs === null ? t('admin.notKnownYet') : formatDuration(counts.averageMs)}
                    </span>
                    <span className="mt-auto text-small text-ink-muted">
                      {counts.timed
                        ? t(counts.timed === 1 ? 'admin.fromOneDecision' : 'admin.fromDecisions', {
                            count: formatNumber(counts.timed),
                          })
                        : t('admin.countedFromTheNextDecision')}
                    </span>
                  </div>
                </li>
              </ul>
              <FilterBar
                values={values}
                onChange={set}
                fields={[
                  {
                    name: 'status',
                    label: t('common.show'),
                    options: {
                      '': t('admin.waiting2'),
                      approved: t('common.approved'),
                      rejected: t('common.needsChanges'),
                    },
                  },
                  {
                    name: 'module',
                    label: t('admin.section'),
                    options: {
                      '': t('admin.allSections'),
                      ...Object.fromEntries(modules.map((name) => [name, SECTION[name].label])),
                    },
                  },
                ]}
              />
              {data.length ? (
                <DataTable
                  label={t('admin.approvals')}
                  columns={columns}
                  rows={data}
                  actions={
                    status === 'pending' ? (row) => <Decide row={row} onReject={setRejecting} /> : undefined
                  }
                />
              ) : (
                <StateCard icon="fact_check" title={EMPTY[status]} />
              )}
              <Pager meta={meta} onPage={(page) => set({ page })} />
            </>
          );
        }}
      </Loaded>
      {rejecting && <Reject row={rejecting} onClose={() => setRejecting(null)} />}
    </>
  );
}
