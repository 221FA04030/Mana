import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { ContentCard } from '../../components/ContentCard.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LoadError, pillButton, StateCard } from '../../components/StateCard.jsx';
import { MODULES, TILE_CLASSES } from '../../config/modules.js';
import { apiGet } from '../../lib/api.js';
import { usePageTitle } from '../../lib/usePageTitle.js';

const MODULE = Object.fromEntries(MODULES.map((module) => [module.key, module]));

const NothingFound = ({ query }) => (
  <StateCard
    icon="search"
    title={`Nothing found for "${query}"`}
    action={
      <Link to="/explore" className={pillButton}>
        Browse categories
      </Link>
    }
  >
    Try a simpler word, like &quot;bike&quot; or &quot;biryani&quot;.
  </StateCard>
);

const CategoryChip = ({ module }) => (
  <Link
    to={module.path}
    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-bold ${TILE_CLASSES[module.tile]}`}
  >
    <Icon name={module.icon} size={16} />
    {module.label}
  </Link>
);

function Group({ group }) {
  const { category, kind, items, hasMore, wanted } = group;
  const { label, path } = MODULE[category];
  const all = wanted ? `${path}?q=${encodeURIComponent(wanted)}` : path;
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-extrabold">{label}</h2>
        {hasMore && (
          <Link
            to={all}
            aria-label={`See all in ${label}`}
            className="text-[13px] font-bold text-brand-green"
          >
            See All
          </Link>
        )}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id} className="min-w-0">
            <ContentCard kind={kind} item={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Results({ groups, query }) {
  if (!groups.length) return <NothingFound query={query} />;
  const named = groups.filter((group) => group.isNamed);
  return (
    <>
      {named.length > 0 && (
        <ul aria-label="Categories" className="flex flex-wrap gap-2">
          {named.map(({ category }) => (
            <li key={category}>
              <CategoryChip module={MODULE[category]} />
            </li>
          ))}
        </ul>
      )}
      {groups
        .filter(({ items }) => items.length)
        .map((group) => (
          <Group key={group.category} group={group} />
        ))}
    </>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim().slice(0, 80);
  usePageTitle(query ? `Search: ${query}` : 'Search');
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['search', query],
    queryFn: async ({ signal }) => (await apiGet('/search', { query: { q: query }, signal })).data,
    enabled: Boolean(query),
  });
  let content;
  if (!query) content = <StateCard icon="search" title="Type what you're looking for above" />;
  else if (isError) content = <LoadError title="Search isn't available" error={error} onRetry={refetch} />;
  else if (isPending)
    content = (
      <div
        role="status"
        aria-label="Loading"
        className="h-40 rounded-2xl bg-tile-gray motion-safe:animate-pulse"
      />
    );
  else content = <Results groups={data} query={query} />;
  return (
    <div className="flex flex-col gap-4 px-4">
      <h1 className="text-[17px] font-extrabold break-words">
        {query ? `Results for "${query}"` : 'Search Tenali'}
      </h1>
      {content}
    </div>
  );
}
