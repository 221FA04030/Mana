import { Button } from './Button.jsx';
import { pulseClass } from './Skeleton.jsx';
import { LoadError } from './StateCard.jsx';

/** Shows a usePages result: loading, failed, empty, or the items with a "Show more" button. */
export function PagedList({ pages, className, empty, errorTitle, children }) {
  const { items, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = pages;
  if (isPending) {
    return (
      <div role="status" aria-label="Loading" className={className}>
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`h-52 ${pulseClass}`} />
        ))}
      </div>
    );
  }
  if (isError && !items.length) return <LoadError title={errorTitle} error={error} onRetry={refetch} />;
  if (!items.length && !hasNextPage) return empty;
  return (
    <>
      <ul className={className}>
        {items.map((item) => (
          <li key={item.id} className="min-w-0">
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
          {isFetchingNextPage ? 'Loading…' : 'Show more'}
        </Button>
      )}
    </>
  );
}
