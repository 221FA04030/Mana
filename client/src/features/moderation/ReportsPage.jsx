import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FormError } from '../../components/Field.jsx';
import { PagedList, quietButton } from '../../components/PagedList.jsx';
import { REASONS } from '../../components/ReportButton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { CONTENT } from '../../config/content.js';
import { timeAgo } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { AdminPage } from './AdminPage.jsx';
import { ReasonForm } from './ReasonForm.jsx';
import { useModeration } from './useModeration.js';

function Reported({ item }) {
  const { id, kind, card, count, since, reports, isHidden } = item;
  const [isHiding, setHiding] = useState(false);
  const action = useModeration(kind, id);
  const { page, noun } = CONTENT[kind];
  return (
    <article className="flex h-full flex-col gap-3 rounded-2xl border border-border p-3">
      <div>
        <p className="text-[12px] text-ink-muted">
          {count === 1 ? '1 report' : `${count} reports`} about a {noun} · {timeAgo(since)}
        </p>
        <Link to={`${page}/${id}`} className="line-clamp-3 text-[14px] font-bold break-words underline">
          {card.title ?? card.name ?? card.text}
        </Link>
      </div>
      <ul aria-label="What people said" className="flex flex-col gap-1 text-[13px]">
        {reports.map(({ reason, note }, i) => (
          <li key={i} className="break-words">
            <span className="font-bold">{REASONS[reason]}</span>
            {note && `: ${note}`}
          </li>
        ))}
      </ul>
      {isHiding ? (
        <ReasonForm
          label="Hide it"
          action={action}
          onSend={(note) => action.mutate({ step: 'hide', note })}
          onCancel={() => setHiding(false)}
        />
      ) : (
        <div className="mt-auto flex flex-wrap gap-2">
          {!isHidden && (
            <button type="button" onClick={() => setHiding(true)} className={quietButton}>
              Hide it
            </button>
          )}
          <button
            type="button"
            disabled={action.isPending}
            onClick={() => action.mutate({ step: 'keep' })}
            className={quietButton}
          >
            {isHidden ? 'Close, already hidden' : 'Nothing wrong'}
          </button>
        </div>
      )}
      <FormError error={action.error} />
    </article>
  );
}

function Reports() {
  const reported = usePages(['moderation', 'reports'], '/moderation/reports', {}, { staleTime: 0 });
  return (
    <PagedList
      pages={reported}
      className="grid gap-3 md:grid-cols-2"
      errorTitle="Reports didn't load"
      empty={<StateCard icon="check" title="Nothing has been reported" />}
    >
      {(item) => <Reported item={item} />}
    </PagedList>
  );
}

/** For admins: what people reported, most reported first. */
export const ReportsPage = () => (
  <AdminPage title="Reports">
    <Reports />
  </AdminPage>
);
