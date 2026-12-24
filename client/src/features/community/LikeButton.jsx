import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Icon } from '../../components/Icon.jsx';
import { apiSend } from '../../lib/api.js';
import { useAction, useGuard } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

/** Answers the tap at once, then settles on what the server says (or goes back if it fails). */
function Like({ post }) {
  const [shown, setShown] = useState({ liked: post.likedByMe, count: post.likeCount });
  const guard = useGuard();
  const client = useQueryClient();
  const send = useAction((liked) => apiSend(liked ? 'PUT' : 'DELETE', `/posts/${post.id}/like`));

  function toggle() {
    const before = shown;
    const liked = !before.liked;
    setShown({ liked, count: before.count + (liked ? 1 : -1) });
    send.mutate(liked, {
      onSuccess: ({ data }) => {
        setShown({ liked: data.likedByMe, count: data.likeCount });
        // Other pages showing this post catch up when they are next opened.
        for (const key of ['posts', 'post', 'home'])
          client.invalidateQueries({ queryKey: [key], refetchType: 'none' });
      },
      onError: () => setShown(before),
    });
  }

  return (
    <button
      type="button"
      aria-pressed={shown.liked}
      aria-label={t('community.likeCountSoFar', { count: shown.count })}
      disabled={send.isPending}
      onClick={() => guard(toggle)}
      className={`inline-flex min-h-9 items-center gap-1 tabular-nums ${shown.liked ? 'text-coral-red' : ''}`}
    >
      <Icon name={shown.liked ? 'favorite_fill' : 'favorite'} size={18} />
      {shown.count}
    </button>
  );
}

/** Fresh numbers from the server start it afresh. */
export const LikeButton = ({ post }) => (
  <Like key={`${post.id}-${post.likedByMe}-${post.likeCount}`} post={post} />
);
