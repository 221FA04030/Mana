import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button, TextLink } from '../../../components/Button.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { FormError } from '../../../components/Field.jsx';
import { REASONS } from '../../../components/ReportButton.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { TypeTabs } from '../../../components/TypeTabs.jsx';
import { can, canContent } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { timeAgo } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, ConfirmDialog, FilterBar, Loaded, Pager, Panel, StatusBadge } from '../ui/parts.jsx';
import { History, Notes } from '../ui/Notes.jsx';
import { useAdmin, useAdminAction, useListQuery } from '../useAdmin.jsx';
import { CASES, formatMoment, KIND_NOUN, STATUS } from '../words.js';
import { t, words } from '../../../i18n/t.js';

const nameOf = ({ text, name, title }) => (text ?? name ?? title ?? '').slice(0, 120);
/** Where the reported thing itself is managed. */
const pageOf = ({ kind, module, id, card }) => {
  if (kind === 'user') return `/admin/users/${id}`;
  if (kind === 'comment') return `/admin/community/${card.postId}`;
  return `/admin/${module}/${id}`;
};

export function ReportsPage() {
  const [values, set] = useListQuery(['status', 'kind']);
  const query = useAdmin('/reports', values);
  const status = values.status ?? 'new';
  const counts = query.data?.meta.counts;
  const tabs = Object.fromEntries(
    Object.entries(CASES).map(([key, [label]]) => [
      `/admin/reports?status=${key}`,
      counts?.[key] ? `${label} (${counts[key]})` : label,
    ]),
  );
  const columns = [
    {
      label: t('admin.reported'),
      isMain: true,
      cell: (row) => (
        <NameCell
          to={`/admin/reports/${row.kind}/${row.id}`}
          name={nameOf(row.card) || KIND_NOUN[row.kind]}
          imageUrl={row.card.imageUrl ?? row.card.avatarUrl ?? row.card.photos?.[0]?.url}
          icon="flag"
        />
      ),
    },
    { label: t('admin.what'), cell: (row) => KIND_NOUN[row.kind] },
    { label: t('admin.reports'), isNumber: true, cell: (row) => row.count },
    {
      label: t('admin.reasons'),
      cell: (row) => [...new Set(row.reports.map(({ reason }) => REASONS[reason]))].join(', '),
    },
    { label: t('admin.firstReport'), cell: (row) => timeAgo(row.since) },
    {
      label: t('admin.status'),
      cell: (row) => (
        <span className="inline-flex flex-wrap justify-end gap-1 lg:justify-start">
          <StatusBadge status={row.status} words={CASES} />
          {row.isHidden && <Badge>{t('common.hidden')}</Badge>}
        </span>
      ),
    },
  ];
  return (
    <>
      <AdminHead title={t('admin.reports')} about={t('admin.whatMembersReportedMostReported')} />
      <TypeTabs label={t('admin.reports')} tabs={tabs} current={`/admin/reports?status=${status}`} />
      <FilterBar
        values={values}
        onChange={set}
        fields={[
          { name: 'kind', label: t('admin.what'), options: { '': t('admin.everything'), ...KIND_NOUN } },
        ]}
      />
      <Loaded query={query} title={t('admin.theReports')}>
        {(data, { meta }) => (
          <>
            {data.length ? (
              <DataTable label={t('admin.reports')} columns={columns} rows={data} />
            ) : (
              <StateCard
                icon="flag"
                title={t('admin.noReportsAreStatus', { status: CASES[status][0].toLowerCase() })}
              />
            )}
            <Pager meta={{ ...meta, total: undefined }} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
    </>
  );
}

const SETTLE = {
  resolved: words({ label: 'admin.closeAsResolved', text: 'admin.useThisWhenItHas' }),
  rejected: words({ label: 'admin.rejectTheReport', text: 'admin.useThisWhenNothingIs' }),
};

function CaseActions({ found }) {
  const navigate = useNavigate();
  const { user } = useMe();
  const { kind, id, module, status, isHidden } = found;
  const [asking, setAsking] = useState(null);
  const settle = useAdminAction((body) => apiSend('POST', `/admin/reports/${kind}/${id}/status`, body));
  const hide = useAdminAction((note) =>
    apiSend('POST', `/admin/content/${module}/${id}/status`, { step: 'hide', note }),
  );
  const removeComment = useAdminAction(
    () => apiSend('DELETE', `/admin/comments/${found.card.postId}/${id}`),
    t('common.commentDeletedSuccessfully'),
  );
  const isOpen = ['new', 'reviewing'].includes(status);
  const mayResolve = isOpen && can(user, 'reports.resolve');
  const mayHide =
    module && !isHidden && !['comment', 'user'].includes(kind) && canContent(user, module, 'approve');
  const close = () => setAsking(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {status !== 'reviewing' && can(user, 'reports.investigate') && (
          <Button isBusy={settle.isPending} onClick={() => settle.mutate({ status: 'reviewing' })}>
            {isOpen ? t('admin.startReviewing') : t('admin.openItAgain')}
          </Button>
        )}
        {mayHide && (
          <Button variant="danger" onClick={() => setAsking('hide')}>
            {t('common.hideIt')}
          </Button>
        )}
        {kind === 'comment' && can(user, 'community.delete') && (
          <Button variant="danger" onClick={() => setAsking('comment')}>
            {t('admin.deleteTheComment')}
          </Button>
        )}
        {mayResolve &&
          Object.entries(SETTLE).map(([key, { label }]) => (
            <Button key={key} variant="quiet" onClick={() => setAsking(key)}>
              {label}
            </Button>
          ))}
        <Button to={pageOf(found)} variant="quiet">
          {kind === 'user' ? t('admin.openTheAccount') : t('admin.openTheContent')}
        </Button>
      </div>
      {!asking && <FormError error={settle.error} />}
      {SETTLE[asking] && (
        <ConfirmDialog
          title={`${SETTLE[asking].label}?`}
          confirm={SETTLE[asking].label}
          reason={{ label: t('admin.whatYouFoundOptionalOnly') }}
          action={settle}
          onClose={close}
          onConfirm={({ reason }) => settle.mutate({ status: asking, note: reason }, { onSuccess: close })}
        >
          <p>{SETTLE[asking].text}</p>
        </ConfirmDialog>
      )}
      {asking === 'hide' && (
        <ConfirmDialog
          title={t('admin.hideThisFromEveryone')}
          confirm={t('common.hideIt')}
          isDanger
          reason={{ label: t('common.reasonForTheOwner') }}
          action={hide}
          onClose={close}
          onConfirm={({ reason }) => hide.mutate(reason, { onSuccess: close })}
        >
          <p>{t('admin.theReportsAboutItAre')}</p>
        </ConfirmDialog>
      )}
      {asking === 'comment' && (
        <ConfirmDialog
          title={t('admin.deleteThisCommentForGood')}
          confirm={t('common.delete')}
          isDanger
          action={removeComment}
          onClose={close}
          onConfirm={() =>
            removeComment.mutate(undefined, {
              onSuccess: () => navigate('/admin/reports', { replace: true }),
            })
          }
        >
          <p>{t('admin.theCommentAndTheReports')}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function Case({ found }) {
  const { user } = useMe();
  const { kind, id, owner, reports, card } = found;
  const person = (one) =>
    one && can(user, 'users.view') ? (
      <TextLink to={`/admin/users/${one.id}`}>{one.name}</TextLink>
    ) : (
      (one?.name ?? t('admin.hiddenForYourRole'))
    );
  return (
    <>
      <AdminHead title={t('admin.reportedKind', { kind: KIND_NOUN[kind].toLowerCase() })} />
      <Panel>
        <p className="flex flex-wrap items-center gap-2">
          <StatusBadge status={found.status} words={CASES} />
          {found.contentStatus && STATUS[found.contentStatus] && kind !== 'user' && (
            <span className="text-small text-ink-muted">
              {t('admin.theContentIsStatus', { status: STATUS[found.contentStatus][0] })}
            </span>
          )}
        </p>
        <CaseActions found={found} />
      </Panel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t('admin.whatWasReported')}>
          <p className="text-reading font-bold break-words whitespace-pre-line">{card.text ?? found.name}</p>
          <Facts rows={[[kind === 'user' ? t('admin.account') : t('common.owner'), person(owner)]]} />
        </Panel>
        <Panel
          title={
            reports.length === 1 ? t('admin.n1Report') : t('admin.countReports', { count: reports.length })
          }
        >
          <ul className="flex flex-col divide-y divide-border">
            {reports.map((report) => (
              <li key={report.id} className="flex flex-col gap-0.5 py-2.5 text-body">
                <span className="font-bold">{REASONS[report.reason]}</span>
                {report.note && <span className="break-words">{report.note}</span>}
                <span className="text-small text-ink-muted">
                  {person(report.reporter)}, {formatMoment(report.at)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <Notes
          notes={found.notes}
          path={`/reports/${kind}/${id}`}
          mayAdd={can(user, 'reports.investigate')}
        />
        <History history={found.history} />
      </div>
    </>
  );
}

export function CasePage() {
  const { kind, id } = useParams();
  const query = useAdmin(`/reports/${kind}/${id}`);
  return (
    <Loaded query={query} title={t('admin.thisReport')}>
      {(found) => <Case key={found.id} found={found} />}
    </Loaded>
  );
}
