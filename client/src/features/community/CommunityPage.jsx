import { useLocality } from '../../app/LocalityContext.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { ALL_TENALI } from '../../config/localities.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { FeedPost } from './FeedPost.jsx';

export function CommunityPage() {
  usePageTitle('Community');
  const { locality, choose } = useLocality();
  const isEverywhere = locality === ALL_TENALI;
  const posts = usePages(['posts'], '/posts', isEverywhere ? {} : { locality });
  const seeAll = !isEverywhere && (
    <button
      type="button"
      onClick={() => choose(ALL_TENALI)}
      className="text-[13px] font-bold text-brand-green"
    >
      See all of Tenali
    </button>
  );
  return (
    <div className="flex flex-col gap-3 px-4">
      <PageTop
        title={isEverywhere ? 'Community Around You' : `Community in ${locality}`}
        action={{ to: '/community/new', label: 'Create post' }}
      />
      <PagedList
        pages={posts}
        className="grid gap-3 md:grid-cols-2"
        errorTitle="Posts didn't load"
        empty={
          <StateCard icon="forum" title="No posts here yet" action={seeAll}>
            Share something with your neighbours.
          </StateCard>
        }
      >
        {(post) => <FeedPost post={post} />}
      </PagedList>
    </div>
  );
}
