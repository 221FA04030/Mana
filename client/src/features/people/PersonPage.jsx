import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { Photo } from '../../components/Photo.jsx';
import { apiGet } from '../../lib/api.js';
import { joinParts } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { FeedPost } from '../community/FeedPost.jsx';
import { ListingCard } from '../home/components/cards.jsx';

const monthAndYear = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' });
const none = (text) => <p className="text-[13px] text-ink-muted">{text}</p>;

function Person({ person }) {
  const listings = usePages(['listings'], '/listings', { owner: person.id });
  const posts = usePages(['posts'], '/posts', { author: person.id });
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Photo src={person.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-extrabold">{person.name}</h1>
          <p className="text-[12px] text-ink-muted">
            {joinParts(person.locality, `Joined ${monthAndYear.format(new Date(person.joinedAt))}`)}
          </p>
        </div>
      </div>
      <h2 className="text-[15px] font-extrabold">Listings</h2>
      <PagedList
        pages={listings}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        errorTitle="Listings didn't load"
        empty={none('No listings right now.')}
      >
        {(item) => <ListingCard item={item} />}
      </PagedList>
      <h2 className="text-[15px] font-extrabold">Posts</h2>
      <PagedList
        pages={posts}
        className="grid gap-3 md:grid-cols-2"
        errorTitle="Posts didn't load"
        empty={none('No posts yet.')}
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
    <div className="px-4">
      <DetailState
        query={person}
        icon="person"
        missing="We couldn't find this person"
        back={{ to: '/community', label: 'Go to Community' }}
      >
        {(data) => <Person key={data.id} person={data} />}
      </DetailState>
    </div>
  );
}
