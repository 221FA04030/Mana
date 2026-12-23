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
import { COMPACT_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { apiGet } from '../../lib/api.js';
import { joinParts } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useMe } from '../auth/useAuth.js';
import { FeedPost } from '../community/FeedPost.jsx';
import { useSavedIds } from '../listings/useSavedIds.js';

const monthAndYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });

function Person({ person }) {
  const listings = usePages(['listings'], '/listings', { owner: person.id });
  const { user } = useMe();
  const savedIds = useSavedIds();
  const posts = usePages(['posts'], '/posts', { author: person.id });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Photo src={person.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
        <div className="min-w-0">
          <p className="text-small text-ink-muted">
            {joinParts(person.locality, `Joined ${monthAndYear.format(new Date(person.joinedAt))}`)}
          </p>
        </div>
      </div>
      {user && user.id !== person.id && (
        <div className="max-w-form">
          <ReportButton kind="user" targetId={person.id} />
        </div>
      )}
      <SectionHeading>Listings</SectionHeading>
      <PagedList
        pages={listings}
        className={COMPACT_GRID}
        Skeleton={GridCardSkeleton}
        errorTitle="Listings didn't load"
        empty={<EmptyNote>No listings right now.</EmptyNote>}
      >
        {(item) => <ListingCard item={item} savedIds={savedIds} />}
      </PagedList>
      <SectionHeading>Posts</SectionHeading>
      <PagedList
        pages={posts}
        className={WIDE_GRID}
        errorTitle="Posts didn't load"
        empty={<EmptyNote>No posts yet.</EmptyNote>}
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
  usePageTitle(person.data?.name ?? 'Profile');
  return (
    <Page>
      <PageTop title={person.isPending ? '' : (person.data?.name ?? 'Profile')} />
      <DetailState
        query={person}
        icon="person"
        missing="We couldn't find this person"
        back={{ to: '/community', label: 'Go to Community' }}
      >
        {(data) => <Person key={data.id} person={data} />}
      </DetailState>
    </Page>
  );
}
