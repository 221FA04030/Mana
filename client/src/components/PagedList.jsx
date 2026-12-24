import { Button } from './Button.jsx';
import { pulseClass } from './Skeleton.jsx';
import { cardClass } from './surfaces.js';
import { LoadError } from './StateCard.jsx';
import { t } from '../i18n/t.js';

/** The shape of a card with a photo, so little moves when the real ones come. */
const CardSkeleton = () => (
  <div className={`overflow-hidden ${cardClass}`}>
    <div className="aspect-4/3 bg-tile-gray motion-safe:animate-pulse" />
    <div className="flex flex-col gap-2 p-3">
      <div className={`h-4 w-3/4 ${pulseClass}`} />
      <div className={`h-3 w-1/2 ${pulseClass}`} />
    </div>
  </div>
);

/**
 * Shows a usePages result: loading, failed, empty, or the items with a "Show more" button. `Skeleton` stands for a
 * card of another shape while loading. `isWide` says which items take two columns.
 */
export function PagedList({
  pages,
  className,
  empty,
  errorTitle,
  Skeleton = CardSkeleton,
  isWide,
  children,
}) {
  const { items, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = pages;
  if (isPending) {
    const isGrid = className.includes('grid');
    return (
      <div role="status" aria-label={t('common.loading')} className={className}>
        {[0, 1, 2, 3].map((n) =>
          isGrid ? <Skeleton key={n} /> : <div key={n} className={`h-20 ${pulseClass}`} />,
        )}
      </div>
    );
  }
  if (isError && !items.length) return <LoadError title={errorTitle} error={error} onRetry={refetch} />;
  if (!items.length && !hasNextPage) return empty;
  return (
    <>
      <ul className={className}>
        {items.map((item) => (
          <li key={item.id} className={`min-w-0 ${isWide?.(item) ? 'col-span-2' : ''}`}>
            {children(item)}
          </li>
        ))}
      </ul>
      {isError && (
        <p role="alert" className="text-center text-small font-semibold text-coral-red">
          {error.message}
        </p>
      )}
      {hasNextPage && (
        <Button
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
          variant="quiet"
          className="self-center"
        >
          {isFetchingNextPage ? t('common.loading2') : t('common.showMore')}
        </Button>
      )}
    </>
  );
}
