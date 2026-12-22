import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { REASONS } from '../../components/ReportButton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID, cardClass } from '../../components/surfaces.js';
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
    <article className={`flex h-full flex-col gap-3 p-3 ${cardClass}`}>
      <div>
        <p className="text-small text-ink-muted">
          {count === 1 ? '1 report' : `${count} reports`} about a {noun} · {timeAgo(since)}
        </p>
        <Link to={`${page}/${id}`} className="line-clamp-3 text-reading font-bold break-words underline">
          {card.title ?? card.name ?? card.text}
        </Link>
      </div>
      <ul aria-label="What people said" className="flex flex-col gap-1 text-body">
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
            <Button onClick={() => setHiding(true)} variant="quiet">
              Hide it
            </Button>
          )}
          <Button disabled={action.isPending} onClick={() => action.mutate({ step: 'keep' })} variant="quiet">
            {isHidden ? 'Close, already hidden' : 'Nothing wrong'}
          </Button>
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
      className={WIDE_GRID}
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
