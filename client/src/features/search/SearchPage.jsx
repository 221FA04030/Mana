import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { ContentCard, isWideCard } from '../../components/ContentCard.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { LoadError, StateCard } from '../../components/StateCard.jsx';
import { CARD_GRID, COMPACT_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { moduleOf, TILE_CLASSES } from '../../config/modules.js';
import { apiGet } from '../../lib/api.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useSavedIds } from '../listings/useSavedIds.js';
import { t } from '../../i18n/t.js';

const NothingFound = ({ query }) => (
  <StateCard
    icon="search"
    title={t('search.nothingFoundForQuery', { query })}
    action={<Button to="/explore">{t('common.browseCategories')}</Button>}
  >
    {t('search.tryASimplerWordLike')}
  </StateCard>
);

const CategoryChip = ({ module }) => (
  <Link
    to={module.path}
    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-body font-bold ${TILE_CLASSES[module.tile]}`}
  >
    <Icon name={module.icon} size={16} />
    <span className="text-ink">{module.label}</span>
  </Link>
);

function Group({ group, savedIds }) {
  const { category, kind, items, hasMore, wanted } = group;
  const { label, path } = moduleOf(category);
  const columns = isWideCard(kind, items[0]) ? WIDE_GRID : COMPACT_GRID;
  const all = wanted ? `${path}${path.includes('?') ? '&' : '?'}q=${encodeURIComponent(wanted)}` : path;
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <SectionHeading>{label}</SectionHeading>
        {hasMore && (
          <span className="shrink-0 text-body">
            <TextLink to={all} aria-label={t('search.seeAllInLabel', { label })}>
              {t('common.seeAll')}
            </TextLink>
          </span>
        )}
      </div>
      <ul className={kind === 'post' ? CARD_GRID : columns}>
        {items.map((item) => (
          <li key={item.id} className="min-w-0">
            <ContentCard kind={kind} item={item} savedIds={savedIds} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Results({ groups, query }) {
  const savedIds = useSavedIds();
  if (!groups.length) return <NothingFound query={query} />;
  const named = groups.filter((group) => group.isNamed);
  return (
    <>
      {named.length > 0 && (
        <ul aria-label={t('common.categories')} className="flex flex-wrap gap-2">
          {named.map(({ category }) => (
            <li key={category}>
              <CategoryChip module={moduleOf(category)} />
            </li>
          ))}
        </ul>
      )}
      {groups
        .filter(({ items }) => items.length)
        .map((group) => (
          <Group key={group.category} group={group} savedIds={savedIds} />
        ))}
    </>
  );
}

export function SearchPage() {
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim().slice(0, 80);
  usePageTitle(query ? t('search.searchQuery', { query }) : t('common.search'));
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['search', query],
    queryFn: async ({ signal }) => (await apiGet('/search', { query: { q: query }, signal })).data,
    enabled: Boolean(query),
  });
  let content;
  if (!query) content = <StateCard icon="search" title={t('search.typeWhatYoureLookingFor')} />;
  else if (isError)
    content = <LoadError title={t('search.searchIsntAvailable')} error={error} onRetry={refetch} />;
  else if (isPending) content = <Skeleton className="h-40" />;
  else content = <Results groups={data} query={query} />;
  return (
    <Page>
      <PageTop title={query ? t('search.resultsForQuery', { query }) : t('navigation.searchTenali')} />
      {content}
    </Page>
  );
}
