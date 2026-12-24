import { CONTENT } from '../../config/content.js';
import { apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';
import { useJustShared } from '../community/justShared.js';
import { SUBMITTED } from './submission.js';
import { t } from '../../i18n/t.js';

const PLACES = { post: { api: '/posts', key: 'post', list: 'posts' }, ...SUBMITTED };

/** Every list that can show something people publish, beside its own. */
const SHOWN_IN = [['home'], ['search'], ['saved'], ['notifications'], ['activity-counts'], ['moderation']];

/** Deletes something the person published, wherever its button is. `kind` is the API's: 'post', 'listing', 'place'… */
export function useDelete(kind, id) {
  const { api, key, list } = PLACES[kind];
  const { noun } = CONTENT[kind];
  const { shared, clear } = useJustShared();
  return useAction(
    async () => {
      await apiSend('DELETE', `${api}/${id}`);
      if (kind === 'post' && shared?.id === id) clear();
    },
    {
      // A promotion shows only while its place or event does, so it goes stale with them.
      refresh: [[list], ['promotions'], ...(kind === 'promotion' ? [] : [['promotion']]), ...SHOWN_IN],
      gone: [key, id],
      done: t('common.nounDeleted', { noun }),
    },
  );
}
