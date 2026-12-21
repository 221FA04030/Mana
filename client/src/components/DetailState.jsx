import { Link } from 'react-router-dom';
import { LoadError, pillButton, StateCard } from './StateCard.jsx';

/** One item's page: loading, gone, failed, or the item itself. */
export function DetailState({ query, icon, missing, back, children }) {
  const { data, isPending, error, refetch } = query;
  if (data) return children(data);
  if (isPending) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="h-72 rounded-2xl bg-tile-gray motion-safe:animate-pulse"
      />
    );
  }
  if (error.status !== 404)
    return <LoadError title="This page didn't load" error={error} onRetry={refetch} />;
  const goBack = (
    <Link to={back.to} className={pillButton}>
      {back.label}
    </Link>
  );
  return <StateCard icon={icon} title={missing} action={goBack} />;
}
