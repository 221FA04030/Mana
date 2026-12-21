import { LoadError, StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PostCard } from '../home/components/cards.jsx';
import { useHome } from '../home/useHome.js';

export function CommunityPage() {
  usePageTitle('Community');
  const { data, isPending, isError, error, refetch } = useHome();
  return (
    <div className="flex flex-col gap-3 px-4">
      <h1 className="text-[17px] font-extrabold">Community Around You</h1>
      {isPending && (
        <div
          role="status"
          aria-label="Loading"
          className="h-72 rounded-2xl bg-tile-gray motion-safe:animate-pulse"
        />
      )}
      {isError && !data && <LoadError title="Posts didn't load" error={error} onRetry={refetch} />}
      {data?.community.length === 0 && (
        <StateCard icon="forum" title="No posts yet">
          Posts from people around Tenali will show here.
        </StateCard>
      )}
      {data?.community.length > 0 && (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.community.map((post) => (
            <li key={post.id} className="min-w-0">
              <PostCard post={post} wide />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
