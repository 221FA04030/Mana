import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { ListingCard } from '../../components/ContentCard.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { EmptyNote } from '../../components/EmptyNote.jsx';
import { GridCardSkeleton } from '../../components/GridCard.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { RoleBadge } from '../../components/RoleBadge.jsx';
import { cardClass, COMPACT_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { apiGet } from '../../lib/api.js';
import { joinParts } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';
import { FeedPost } from '../community/FeedPost.jsx';
import { useSavedIds } from '../listings/useSavedIds.js';
import { BlockButton } from './blocking.jsx';
import { t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';
import { inLanguage } from '../../lib/locale.js';

const monthAndYear = inLanguage(Intl.DateTimeFormat, 'en-IN', { month: 'long', year: 'numeric' });

function Person({ person }) {
  const listings = usePages(['listings'], '/listings', { owner: person.id });
  const { user } = useMe();
  const savedIds = useSavedIds();
  const posts = usePages(['posts'], '/posts', { author: person.id });
  return (
    <div className="flex flex-col gap-4">
      <div className={`flex items-center gap-3 p-4 ${cardClass}`}>
        <Photo src={person.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <RoleBadge person={person} />
          <p className="text-small text-ink-muted">
            {joinParts(
              localityName(person.locality),
              t('people.joinedValue', { value: monthAndYear(new Date(person.joinedAt)) }),
            )}
          </p>
        </div>
      </div>
      {user && user.id !== person.id && (
        <div className="flex max-w-form flex-wrap gap-2">
          <ReportButton kind="user" targetId={person.id} />
          <BlockButton person={person} />
        </div>
      )}
      <SectionHeading>{t('common.listings')}</SectionHeading>
      <PagedList
        pages={listings}
        className={COMPACT_GRID}
        Skeleton={GridCardSkeleton}
        errorTitle={t('common.listingsDidntLoad')}
        empty={<EmptyNote>{t('people.noListingsRightNow')}</EmptyNote>}
      >
        {(item) => <ListingCard item={item} savedIds={savedIds} />}
      </PagedList>
      <SectionHeading>{t('common.posts')}</SectionHeading>
      <PagedList
        pages={posts}
        className={WIDE_GRID}
        errorTitle={t('common.postsDidntLoad')}
        empty={<EmptyNote>{t('common.noPostsYet')}</EmptyNote>}
      >
        {(post) => <FeedPost post={post} />}
      </PagedList>
    </div>
  );
}

export function PersonPage() {
  const { id } = useParams();
  const person = useQuery({
    queryKey: ['person', id],
    queryFn: async ({ signal }) => (await apiGet(`/users/${id}`, { signal })).data,
  });
  usePageTitle(person.data?.name ?? t('navigation.profile'));
  return (
    <Page>
      <PageTop title={person.isPending ? '' : (person.data?.name ?? t('navigation.profile'))} />
      <DetailState
        query={person}
        icon="person"
        missing={t('people.weCouldntFindThisPerson')}
        back={{ to: '/community', label: t('common.goToCommunity') }}
      >
        {(data) => <Person key={data.id} person={data} />}
      </DetailState>
    </Page>
  );
}
