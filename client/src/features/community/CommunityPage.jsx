import { useLocality } from '../../app/LocalityContext.jsx';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { ListHead } from '../../components/Filters.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { IconTile } from '../../components/IconTile.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { CARD_GRID, cardClass, WIDE_GRID } from '../../components/surfaces.js';
import { ALL_TENALI } from '../../config/localities.js';
import { TOPIC_ICONS, TOPICS } from '../../config/topics.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventCard } from '../home/components/cards.jsx';
import { Composer } from './Composer.jsx';
import { FeedPost } from './FeedPost.jsx';
import { PostShared } from './PostShared.jsx';

/** Not a topic of posts: it shows the town's own events. */
const EVENTS = 'events';
const CHIPS = { question: 'Questions', update: 'Updates', recommend: 'Recommendations', [EVENTS]: 'Events' };
const CHIP_ICONS = { ...TOPIC_ICONS, [EVENTS]: 'celebration' };

const Top = ({ where }) => (
  <header className="flex flex-col gap-1">
    <div className="flex items-center gap-2">
      <BackButton />
      <span className="max-xs:hidden">
        <IconTile icon="groups" tile="green" size="sm" />
      </span>
      <div className="min-w-0 flex-1">
        <PageHeading>Community</PageHeading>
      </div>
      <Button to="/community/new" className="shrink-0 whitespace-nowrap">
        <Icon name="add" size={18} />
        Create Post
      </Button>
    </div>
    <p className="text-body text-ink-muted">Ask, share and help out with people in {where}.</p>
  </header>
);

const Empty = ({ icon, title, children, action }) => (
  <div className={`flex flex-col items-center gap-2 px-6 py-10 text-center ${cardClass}`}>
    <span className="mb-1 inline-flex h-20 w-20 items-center justify-center rounded-full bg-tile-green text-brand-green">
      <Icon name={icon} size={40} />
    </span>
    <p className="text-title leading-tight font-extrabold">{title}</p>
    <p className="max-w-sm text-body text-ink-muted">{children}</p>
    <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>
  </div>
);

function Events() {
  const events = usePages(['events'], '/events');
  return (
    <PagedList
      pages={events}
      className={CARD_GRID}
      errorTitle="Events didn't load"
      empty={
        <Empty icon="celebration" title="No events yet" action={<Button to="/events/new">Add Event</Button>}>
          Invite people to a festival, class or get-together.
        </Empty>
      }
    >
      {(event) => <EventCard item={event} />}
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
            ? `Posts about “${words.q}”`
            : (TOPICS[words.topic] ?? (words.sort ? 'Trending this month' : 'Latest posts'))
        }
        sorts={{ '': 'Latest', popular: 'Trending' }}
        values={words}
        onApply={setWords}
      />
      <PagedList
        pages={posts}
        className={WIDE_GRID}
        errorTitle="Posts didn't load"
        empty={
          <Empty
            icon="forum"
            title={isFiltered ? 'No posts match' : 'No posts here yet'}
            action={
              <>
                <Button to="/community/new">Create Post</Button>
                {isFiltered && (
                  <Button variant="quiet" onClick={() => setWords({})}>
                    See all posts
                  </Button>
                )}
                {!isEverywhere && (
                  <Button variant="quiet" onClick={() => choose(ALL_TENALI)}>
                    See all of Tenali
                  </Button>
                )}
              </>
            }
          >
            Be the first: ask a question or share something with your neighbours.
          </Empty>
        }
      >
        {(post) => <FeedPost post={post} isFeed />}
      </PagedList>
    </>
  );
}

export function CommunityPage() {
  usePageTitle('Community');
  const { locality } = useLocality();
  const [words, setWords] = useFilters(['q', 'topic', 'sort']);
  const { topic } = words;
  // A shared link may name a topic that has no chip of its own.
  const chips = TOPICS[topic] && !CHIPS[topic] ? { ...CHIPS, [topic]: TOPICS[topic] } : CHIPS;
  const isEvents = topic === EVENTS;
  return (
    <Page>
      <Top where={locality === ALL_TENALI ? 'Tenali' : locality} />
      <Chips
        label="Topics"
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
