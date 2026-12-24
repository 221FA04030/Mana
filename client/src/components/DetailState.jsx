import { Button } from './Button.jsx';
import { Skeleton } from './Skeleton.jsx';
import { LoadError, StateCard } from './StateCard.jsx';
import { t } from '../i18n/t.js';

/** One item's page: loading, gone, failed, or the item itself. */
export function DetailState({ query, icon, missing, back, children }) {
  const { data, isPending, error, refetch } = query;
  // What was here a moment ago may have been deleted since: then the page says so.
  if (data && error?.status !== 404) return children(data);
  if (isPending) {
    return <Skeleton className="h-72" />;
  }
  if (error.status !== 404)
    return <LoadError title={t('common.thisPageDidntLoad')} error={error} onRetry={refetch} />;
  const goBack = <Button to={back.to}>{back.label}</Button>;
  return <StateCard icon={icon} title={missing} action={goBack} />;
}
