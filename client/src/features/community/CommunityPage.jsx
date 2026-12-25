import { useLocality } from '../../app/LocalityContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID } from '../../components/surfaces.js';
import { ALL_TENALI, localityName } from '../../config/localities.js';
import { TOPIC_ICONS, TOPICS } from '../../config/topics.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventListCard } from '../events/EventListCard.jsx';
import { useSavedIds } from '../listings/useSavedIds.js';
import { Composer } from './Composer.jsx';
import { FeedPost } from './FeedPost.jsx';
import { PostShared } from './PostShared.jsx';
import { t, words } from '../../i18n/t.js';

/** Not a topic of posts: it shows the town's own events. */
const EVENTS = 'events';
const CHIPS = words({
  question: 'common.questions',
  update: 'community.updates',
  recommend: 'common.recommendations',
  [EVENTS]: 'common.events',
});
const CHIP_ICONS = { ...TOPIC_ICONS, [EVENTS]: 'celebration' };

function Events() {
  const events = usePages(['events'], '/events');
  const savedIds = useSavedIds();
  return (
    <PagedList
      pages={events}
      className={WIDE_GRID}
      isWide
      errorTitle={t('common.eventsDidntLoad')}
      empty={
        <StateCard
          icon="celebration"
          title={t('community.noEventsYet')}
          action={<Button to="/events/new">{t('common.addEvent')}</Button>}
        >
          {t('common.invitePeopleToAFestival')}
        </StateCard>
      }
    >
      {(event) => <EventListCard item={event} savedIds={savedIds} />}
    </PagedList>
  );
}

function Posts({ words, setWords }) {
  const { locality, choose } = useLocality();
  const isEverywhere = locality === ALL_TENALI;
  const posts = usePages(['posts'], '/posts', { ...words, ...(!isEverywhere && { locality }) });
  const isFiltered = Object.keys(words).length > 0;
  return (
    <>
      <ListHead
        title={
          words.q
            ? t('community.postsAboutQ', { q: words.q })
            : (TOPICS[words.topic] ??
              (words.sort ? t('community.trendingThisMonth') : t('community.latestPosts')))
        }
        sorts={{ '': t('common.latest'), popular: t('community.trending') }}
        values={words}
        onApply={setWords}
      />
      <PagedList
        pages={posts}
        className={WIDE_GRID}
        errorTitle={t('common.postsDidntLoad')}
        empty={
          <StateCard
            icon="forum"
            title={isFiltered ? t('community.noPostsMatch') : t('community.noPostsHereYet')}
            action={
              <>
                <Button to="/community/new">{t('common.createPost')}</Button>
                {isFiltered && (
                  <Button variant="quiet" onClick={() => setWords({})}>
                    {t('community.seeAllPosts')}
                  </Button>
                )}
                {!isEverywhere && (
                  <Button variant="quiet" onClick={() => choose(ALL_TENALI)}>
                    {t('community.seeAllOfTenali')}
                  </Button>
                )}
              </>
            }
          >
            {t('community.beTheFirstAskA')}
          </StateCard>
        }
      >
        {(post) => <FeedPost post={post} isFeed />}
      </PagedList>
    </>
  );
}

export function CommunityPage() {
  usePageTitle(t('navigation.community'));
  const { locality } = useLocality();
  const [words, setWords] = useFilters(['q', 'topic', 'sort']);
  const { topic } = words;
  // A shared link may name a topic that has no chip of its own.
  const chips = TOPICS[topic] && !CHIPS[topic] ? { ...CHIPS, [topic]: TOPICS[topic] } : CHIPS;
  const isEvents = topic === EVENTS;
  return (
    <Page>
      <FeatureHead
        photo="gandhi-chowk"
        title={t('navigation.community')}
        about={t('community.askShareAndHelpOut', {
          where: localityName(locality === ALL_TENALI ? 'Tenali' : locality),
        })}
      />
      <Filters
        noun={t('community.postsNoun')}
        values={words}
        onApply={(next) => setWords(isEvents ? withFilter(next, 'topic', '') : next)}
        hidden={['topic']}
        isWordsOnly
        action={<PostButton to="/community/new">{t('common.createPost')}</PostButton>}
      />
      <Chips
        label={t('community.topics')}
        look="compact"
        options={toChips(chips, CHIP_ICONS)}
        value={topic}
        onPick={(next) => setWords(next === EVENTS ? { topic: next } : withFilter(words, 'topic', next))}
      />
      {isEvents ? (
        <Events />
      ) : (
        <>
          <Composer topic={topic} />
          <PostShared />
          <Posts words={words} setWords={setWords} />
        </>
      )}
    </Page>
  );
}
