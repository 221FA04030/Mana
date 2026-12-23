import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { showToast } from '../../lib/toast.js';

const KEY = ['just-shared'];

/**
 * The post this person has just published, until they close its card: { post, hasNotice }. There is only ever one,
 * a reload forgets it, and like everything personal it goes when they sign out.
 */
export function useJustShared() {
  const client = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: skipToken, staleTime: Infinity });
  return {
    shared: data ?? null,
    /** `post` is the API's answer. Only what it says is live is called live. */
    share(post) {
      if (post.isHidden === false) client.setQueryData(KEY, { post, hasNotice: true });
      else showToast('success', 'Post submitted successfully!');
    },
    endNotice: () => client.setQueryData(KEY, (now) => now && { ...now, hasNotice: false }),
    clear: () => client.setQueryData(KEY, null),
  };
}
