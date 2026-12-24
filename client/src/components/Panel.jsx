import { SectionHeading } from './Heading.jsx';
import { Skeleton } from './Skeleton.jsx';
import { LoadError } from './StateCard.jsx';
import { t } from '../i18n/t.js';

/** A white card with a heading: the block admin and account pages are made of. */
export const Panel = ({ title, about, action, className = '', children }) => (
  <section
    aria-label={title}
    className={`flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card ${className}`}
  >
    {title && (
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <SectionHeading>{title}</SectionHeading>
          {about && <p className="mt-0.5 text-small text-ink-muted">{about}</p>}
        </div>
        {action}
      </div>
    )}
    {children}
  </section>
);

/** The result of a query whose body is `{ data }`: loading, failed, or `children(data, body)`. */
export function Loaded({ query, title = t('common.thisPage'), height = 'h-72', children }) {
  if (query.data) return children(query.data.data, query.data);
  if (query.isPending) return <Skeleton className={height} />;
  return (
    <LoadError title={t('common.titleDidntLoad', { title })} error={query.error} onRetry={query.refetch} />
  );
}
