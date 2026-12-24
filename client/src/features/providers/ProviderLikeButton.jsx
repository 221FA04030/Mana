import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Icon } from '../../components/Icon.jsx';
import { apiSend } from '../../lib/api.js';
import { useAction, useGuard } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

const likes = (count) => t(count === 1 ? 'counts.like' : 'counts.likes');

/** Answers the tap at once, then settles on what the server says, or goes back if it fails. */
function Like({ provider, isLong, isIconOnly }) {
  const { id, name } = provider;
  const [shown, setShown] = useState({ liked: provider.likedByMe, count: provider.likeCount });
  const guard = useGuard();
  const client = useQueryClient();
  const send = useAction((liked) => apiSend(liked ? 'PUT' : 'DELETE', `/places/${id}/like`));

  function toggle() {
    const before = shown;
    const liked = !before.liked;
    setShown({ liked, count: before.count + (liked ? 1 : -1) });
    send.mutate(liked, {
      onSuccess: ({ data }) => {
        setShown({ liked: data.likedByMe, count: data.likeCount });
        client.setQueryData(['place', id], (place) => place && { ...place, ...data });
        // Lists keep their order under the finger, and catch up when they are next opened.
        for (const key of ['places', 'search', 'home', 'saved'])
          client.invalidateQueries({ queryKey: [key], refetchType: 'none' });
      },
      onError: () => setShown(before),
    });
  }

  const [on, off] = isIconOnly
    ? ['text-brand-green', 'text-brand-green-dark']
    : ['text-coral-red', 'text-ink-muted'];
  return (
    <button
      type="button"
      aria-pressed={shown.liked}
      aria-label={t('providers.likeNameCountSoFar', { name, count: shown.count })}
      disabled={send.isPending}
      onClick={() => guard(toggle)}
      className={`relative z-1 inline-flex items-center gap-1 text-small whitespace-nowrap tabular-nums ${isIconOnly ? 'h-11 w-11 justify-center' : 'min-h-9 min-w-9'}`}
    >
      <Icon
        name={shown.liked ? 'favorite_fill' : 'favorite'}
        size={isIconOnly ? 26 : 18}
        className={shown.liked ? on : off}
      />
      {!isIconOnly && <span className="font-bold text-ink">{shown.count}</span>}
      {isLong && <span className="text-ink-muted">{likes(shown.count)}</span>}
    </button>
  );
}

/**
 * The heart on a provider's card and page. Fresh numbers from the server start it afresh. Their own profile, one
 * that is not live, and lists that do not say whether you like them show only the number. `isIconOnly` is the green
 * heart of the Local Services card, which reads its number out instead of showing it.
 */
export function ProviderLikeButton({ provider, isLong = false, isReadOnly = false, isIconOnly = false }) {
  const { id, likedByMe, likeCount } = provider;
  if (!isReadOnly && likedByMe !== undefined)
    return (
      <Like
        key={`${id}-${likedByMe}-${likeCount}`}
        provider={provider}
        isLong={isLong}
        isIconOnly={isIconOnly}
      />
    );
  return (
    <span className="inline-flex min-h-9 items-center gap-1 text-small whitespace-nowrap tabular-nums">
      <Icon name="favorite" size={18} className="text-ink-muted" />
      <span className="font-bold text-ink">{likeCount}</span>
      <span className={isLong ? 'text-ink-muted' : 'sr-only'}>{likes(likeCount)}</span>
    </span>
  );
}
