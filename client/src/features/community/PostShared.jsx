import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { cardClass } from '../../components/surfaces.js';
import { Tick } from '../../components/Tick.jsx';
import { apiGet } from '../../lib/api.js';
import { Timeline } from '../submissions/Timeline.jsx';
import { useJustShared } from './justShared.js';

const STAYS_MS = 4500;
const LEAVING_MS = 200; // as long as --animate-toast-out
const LOOKS = 4; // how often to look for the post in the feed before saying it could not be confirmed

const Close = ({ label, onClick }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="absolute top-1.5 right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-soft"
  >
    <Icon name="close" size={20} />
  </button>
);

/** Comes up above the floating bar, leaves by itself, and never covers more than its own card. */
function Notice({ onEnd }) {
  const [isLeaving, setLeaving] = useState(false);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const timer = isLeaving
      ? setTimeout(() => end.current(), LEAVING_MS)
      : setTimeout(() => setLeaving(true), STAYS_MS);
    return () => clearTimeout(timer);
  }, [isLeaving]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-bar z-40 flex justify-center px-4 lg:bottom-6">
      <div
        role="status"
        className={`pointer-events-auto relative flex w-full max-w-narrow flex-col items-center gap-1 rounded-panel border border-brand-green/20 bg-tile-green px-6 pt-5 pb-6 text-center shadow-float ${isLeaving ? 'motion-safe:animate-toast-out' : 'motion-safe:animate-slide-up'}`}
      >
        <Tick size="md" />
        <p className="mt-2 text-headline leading-tight font-extrabold text-brand-green-dark">Post shared!</p>
        <p className="text-body text-ink">Your post is now live in the community.</p>
        <Close label="Close notification" onClick={() => setLeaving(true)} />
      </div>
    </div>
  );
}

/** Looks for the post in the list every member gets, so "people can discover it" is seen to be true. */
const useIsInFeed = (post) =>
  useQuery({
    queryKey: ['posts', 'just-shared', post.id],
    queryFn: async ({ signal }) => {
      const { data } = await apiGet('/posts', { query: { author: post.author.id }, signal });
      if (!data.some(({ id }) => id === post.id)) throw new Error('Not in the feed yet');
      return true;
    },
    staleTime: 0,
    retry: LOOKS - 1,
    retryDelay: 3000,
  });

function StatusCard({ post, onClose }) {
  const { data: isFound, isError } = useIsInFeed(post);
  const visibility = isFound
    ? { state: 'done', text: 'People can discover your post.' }
    : {
        state: 'now',
        text: isError ? 'We could not confirm this yet.' : 'Checking that people can see it…',
      };
  const steps = [
    {
      key: 'sent',
      title: 'Post submitted',
      text: 'Your post has been received.',
      state: 'done',
      at: post.createdAt,
    },
    { key: 'live', title: 'Published successfully', text: 'Your post is now live.', state: 'done' },
    { key: 'seen', title: 'Community visibility', ...visibility },
  ];
  return (
    <section
      aria-labelledby="shared-title"
      className={`relative flex flex-col gap-4 p-4 motion-safe:animate-slide-up ${cardClass}`}
    >
      <SectionHeading id="shared-title">Your post&apos;s status</SectionHeading>
      <Timeline steps={steps} />
      <Close label="Close post status" onClick={onClose} />
    </section>
  );
}

/** After publishing: first the notification, then where the post stands. `postId` limits it to that post's page. */
export function PostShared({ postId }) {
  const { shared, endNotice, clear } = useJustShared();
  if (!shared || (postId && shared.post.id !== postId)) return null;
  if (shared.hasNotice) return <Notice key={shared.post.id} onEnd={endNotice} />;
  return <StatusCard key={shared.post.id} post={shared.post} onClose={clear} />;
}
