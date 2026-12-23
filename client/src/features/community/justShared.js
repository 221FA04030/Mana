import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { showToast } from '../../lib/toast.js';

const KEY = ['just-shared'];

/**
 * The post this person has just published, until they close its card. There is only ever one,
 * a reload forgets it, and like everything personal it goes when they sign out.
 */
export function useJustShared() {
  const client = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: skipToken, staleTime: Infinity });
  return {
    shared: data ?? null,
    /** `post` is the API's answer. Only what it says is live is called live. */
    share(post) {
      if (post.isHidden !== false) {
        showToast('success', 'Post submitted successfully!');
        return;
      }
      client.setQueryData(KEY, post);
      showToast(
        'success',
        'Post published successfully!',
        'Your post is now visible to the ManaTenali community.',
      );
    },
    clear: () => client.setQueryData(KEY, null),
  };
}
