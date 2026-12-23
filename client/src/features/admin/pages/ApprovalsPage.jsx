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

const EMPTY = {
  pending: 'Nothing is waiting for approval',
  approved: 'Nothing has been approved here yet',
  rejected: 'Nothing is waiting for its owner to change it',
};

/** Approve at once, or open it to look closer. Approving names the version seen, so a later edit is not approved unseen. */
function Decide({ row, onReject }) {
  const approve = useAdminAction(
    () =>
      apiSend('POST', `/admin/content/${row.module}/${row.id}/status`, {
        step: 'approve',
        version: row.version,
      }),
    'Approved successfully!',
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <FormError error={approve.error} />
      <Button
        size="sm"
        isBusy={approve.isPending}
        aria-label={`Approve ${row.name}`}
        onClick={() => approve.mutate()}
      >
        Approve
      </Button>
      <Button
        size="sm"
        variant="quiet"
        aria-label={`Ask for changes to ${row.name}`}
        onClick={() => onReject(row)}
      >
        Ask for changes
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
    'Sent back to its owner.',
  );
  return (
    <ConfirmDialog
      title={`Send back ${row.name}?`}
      confirm="Ask for changes"
      reason={{ label: 'Reason for the owner' }}
      action={reject}
      onClose={onClose}
      onConfirm={({ reason }) => reject.mutate(reason, { onSuccess: onClose })}
    >
      <p>The owner reads your reason, and can edit it and send it again.</p>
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
      label: 'Name',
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
    { label: 'Section', cell: (row) => SECTION[row.module].label },
    { label: 'Sent by', cell: (row) => row.owner.name },
    { label: 'Locality', cell: (row) => row.locality ?? '-' },
    status === 'pending'
      ? { label: 'Waiting since', cell: (row) => timeAgo(row.waitingSince) }
      : { label: 'Decided', cell: (row) => (row.reviewedAt ? timeAgo(row.reviewedAt) : '-') },
    ...(status === 'rejected' ? [{ label: 'Reason', cell: (row) => row.note ?? '-' }] : []),
  ];
  return (
    <>
      <AdminHead title="Approval Center" about="Everything that waits for a decision, longest first" />
      <Loaded query={query} title="The queue">
        {(data, { meta }) => {
          const { counts, modules } = meta;
          return (
            <>
              <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  ['Waiting', 'schedule', counts.pending],
                  ['Approved', 'check', counts.approved],
                  ['Needs changes', 'edit', counts.rejected],
                ].map(([label, icon, value]) => (
                  <li key={label}>
                    <MetricCard label={label} icon={icon} value={value} />
                  </li>
                ))}
                <li>
                  <div className="flex h-full flex-col gap-2 rounded-card border border-border bg-surface p-3 shadow-card">
                    <span className="text-small leading-tight font-semibold text-ink-muted">
                      Average review time
                    </span>
                    <span className="text-title font-extrabold">
                      {counts.averageMs === null ? 'Not known yet' : formatDuration(counts.averageMs)}
                    </span>
                    <span className="mt-auto text-small text-ink-muted">
                      {counts.timed
                        ? `From ${formatNumber(counts.timed)} ${counts.timed === 1 ? 'decision' : 'decisions'}`
                        : 'Counted from the next decision'}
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
                    label: 'Show',
                    options: { '': 'Waiting', approved: 'Approved', rejected: 'Needs changes' },
                  },
                  {
                    name: 'module',
                    label: 'Section',
                    options: {
                      '': 'All sections',
                      ...Object.fromEntries(modules.map((name) => [name, SECTION[name].label])),
                    },
                  },
                ]}
              />
              {data.length ? (
                <DataTable
                  label="Approvals"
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
