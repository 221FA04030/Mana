import { LoadError } from './StateCard.jsx';

export const quietButton =
  'rounded-full border border-border bg-surface px-4 py-2 text-[13px] font-bold hover:bg-surface-soft disabled:opacity-60';

/** Shows a usePages result: loading, failed, empty, or the items with a "Show more" button. */
export function PagedList({ pages, className, empty, errorTitle, children }) {
  const { items, isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = pages;
  if (isPending) {
    return (
      <div role="status" aria-label="Loading" className={className}>
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-52 rounded-2xl bg-tile-gray motion-safe:animate-pulse" />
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
        <p role="alert" className="text-center text-[12px] font-semibold text-coral-red">
          {error.message}
        </p>
      )}
      {hasNextPage && (
        <button
          type="button"
          disabled={isFetchingNextPage}
          onClick={() => fetchNextPage()}
          className={`${quietButton} self-center`}
        >
          {isFetchingNextPage ? 'Loading…' : 'Show more'}
        </button>
      )}
    </>
  );
}
