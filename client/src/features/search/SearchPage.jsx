import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon.jsx';
import { LoadError, pillButton, StateCard } from '../../components/StateCard.jsx';
import { moduleLink, TILE_CLASSES } from '../../config/modules.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useHome } from '../home/useHome.js';
import { searchHome } from './searchHome.js';

function NothingFound({ query }) {
  const browse = (
    <Link to="/explore" className={pillButton}>
      Browse categories
    </Link>
  );
  return (
    <StateCard icon="search" title={`Nothing found for "${query}"`} action={browse}>
      Try a simpler word, like &quot;bike&quot; or &quot;biryani&quot;.
    </StateCard>
  );
}

function CategoryChip({ module }) {
  return (
    <Link
      to={moduleLink(module)}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-bold ${TILE_CLASSES[module.tile]}`}
    >
      <Icon name={module.icon} size={16} />
      {module.label}
    </Link>
  );
}

function ResultRow({ item }) {
  const { module, title, detail } = item;
  return (
    <Link
      to={item.to ?? moduleLink(module)}
      className="flex items-center gap-3 p-3 -outline-offset-2 hover:bg-surface-soft"
    >
      <span
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TILE_CLASSES[module.tile]}`}
      >
        <Icon name={module.icon} size={20} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-bold">{title}</span>
        <span className="block truncate text-[11px] text-ink-muted">
          {module.label}
          {detail && ` · ${detail}`}
        </span>
      </span>
    </Link>
  );
}

function Results({ home, query }) {
  const { items, modules } = searchHome(home, query);
  if (!items.length && !modules.length) return <NothingFound query={query} />;
  return (
    <>
      {modules.length > 0 && (
        <ul aria-label="Categories" className="flex flex-wrap gap-2">
          {modules.map((m) => (
            <li key={m.key}>
              <CategoryChip module={m} />
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <ul
          aria-label="Results"
          className="divide-y divide-border overflow-hidden rounded-2xl border border-border"
        >
          {items.map((item) => (
            <li key={`${item.module.key}-${item.id}`}>
              <ResultRow item={item} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  usePageTitle(query ? `Search: ${query}` : 'Search');
  const { data, isPending, isError, error, refetch } = useHome();
  return (
    <div className="flex flex-col gap-3 px-4">
      <h1 className="text-[17px] font-extrabold break-words">
        {query ? `Results for "${query}"` : 'Search Tenali'}
      </h1>
      {query && (
        <p className="text-[12px] text-ink-muted">Showing matches from the latest listings on Home.</p>
      )}
      {isPending && (
        <div
          role="status"
          aria-label="Loading"
          className="h-40 rounded-2xl bg-tile-gray motion-safe:animate-pulse"
        />
      )}
      {isError && !data && <LoadError title="Search isn't available" error={error} onRetry={refetch} />}
      {data && query && <Results home={data} query={query} />}
      {data && !query && <StateCard icon="search" title="Type what you're looking for above" />}
    </div>
  );
}
