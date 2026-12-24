import { useQuery } from '@tanstack/react-query';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { cardClass } from '../../components/surfaces.js';
import { apiGet } from '../../lib/api.js';
import { Timeline } from '../submissions/Timeline.jsx';
import { useJustShared } from './justShared.js';
import { t } from '../../i18n/t.js';

const LOOKS = 4; // how often to look for the post in the feed before saying it could not be confirmed

/** Looks for the post in the list every member gets, so "people can discover it" is seen to be true. */
const useIsInFeed = (post) =>
  useQuery({
    queryKey: ['posts', 'just-shared', post.id],
    queryFn: async ({ signal }) => {
      const { data } = await apiGet('/posts', { query: { author: post.author.id }, signal });
      if (!data.some(({ id }) => id === post.id)) throw new Error(t('community.notInTheFeedYet'));
      return true;
    },
    staleTime: 0,
    retry: LOOKS - 1,
    retryDelay: 3000,
  });

function StatusCard({ post, onClose }) {
  const { data: isFound, isError } = useIsInFeed(post);
  const visibility = isFound
    ? { state: 'done', text: t('community.peopleCanDiscoverYourPost') }
    : {
        state: 'now',
        text: isError ? t('community.weCouldNotConfirmThis') : t('community.checkingThatPeopleCanSee'),
      };
  const steps = [
    {
      key: 'sent',
      title: t('community.postSubmitted'),
      text: t('community.yourPostHasBeenReceived'),
      state: 'done',
      at: post.createdAt,
    },
    {
      key: 'live',
      title: t('community.publishedSuccessfully'),
      text: t('community.yourPostIsNowLive'),
      state: 'done',
    },
    { key: 'seen', title: t('community.communityVisibility'), ...visibility },
  ];
  return (
    <section
      aria-labelledby="shared-title"
      className={`relative flex flex-col gap-4 p-4 motion-safe:animate-slide-up ${cardClass}`}
    >
      <SectionHeading id="shared-title">{t('community.yourPostsStatus')}</SectionHeading>
      <Timeline steps={steps} />
      <button
        type="button"
        aria-label={t('community.closePostStatus')}
        onClick={onClose}
        className="absolute top-1.5 right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-soft"
      >
        <Icon name="close" size={20} />
      </button>
    </section>
  );
}

/** Where the post just published stands, under the message that it is live. `postId` limits it to that post's page. */
export function PostShared({ postId }) {
  const { shared, clear } = useJustShared();
  if (!shared || (postId && shared.id !== postId)) return null;
  return <StatusCard key={shared.id} post={shared} onClose={clear} />;
}
