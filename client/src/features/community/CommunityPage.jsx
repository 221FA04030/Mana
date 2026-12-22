import { useLocality } from '../../app/LocalityContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID } from '../../components/surfaces.js';
import { ALL_TENALI } from '../../config/localities.js';
import { TOPIC_ICONS, TOPICS } from '../../config/topics.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PostCard } from '../home/components/cards.jsx';
import { Composer } from './Composer.jsx';
import { FeedPost } from './FeedPost.jsx';

export function CommunityPage() {
  usePageTitle('Community');
  const { locality, choose } = useLocality();
  const [words, setWords] = useFilters(['q', 'topic', 'sort']);
  const isEverywhere = locality === ALL_TENALI;
  const where = isEverywhere ? {} : { locality };
  const posts = usePages(['posts'], '/posts', { ...words, ...where });
  const isFiltered = Object.keys(words).length > 0;
  const seeAll = !isEverywhere && (
    <Button onClick={() => choose(ALL_TENALI)} variant="quiet">
      See all of Tenali
    </Button>
  );
  return (
    <Page>
      <FeatureHead
        photo="gandhi-chowk"
        title={isEverywhere ? 'Community Around You' : `Community in ${locality}`}
        about="Ask, share and help out with people who live here."
        action={{ to: '/community/new', label: 'Create post' }}
      />
      <Filters noun="discussions" values={words} onApply={setWords} hidden={['topic', 'sort']} isWordsOnly />
      <Chips
        label="Topics"
        options={toChips(TOPICS, TOPIC_ICONS)}
        value={words.topic}
        onPick={(topic) => setWords(withFilter(words, 'topic', topic))}
      />
      <Composer />
      {!isFiltered && (
        <PickRail
          title="Trending discussions"
          icon="trending_up"
          queryKey={['posts']}
          path="/posts"
          query={{ sort: 'popular', ...where }}
          keep={({ likeCount, commentCount }) => likeCount + commentCount > 0}
          most={6}
        >
          {(post) => <PostCard post={post} />}
        </PickRail>
      )}
      <ListHead
        title={TOPICS[words.topic] ?? (words.sort ? 'Trending this month' : 'Latest posts')}
        sorts={{ '': 'Latest', popular: 'Trending' }}
        values={words}
        onApply={setWords}
      />
      <PagedList
        pages={posts}
        className={WIDE_GRID}
        errorTitle="Posts didn't load"
        empty={
          <StateCard icon="forum" title={isFiltered ? 'No posts match' : 'No posts here yet'} action={seeAll}>
            Share something with your neighbours.
          </StateCard>
        }
      >
        {(post) => <FeedPost post={post} />}
      </PagedList>
    </Page>
  );
}
