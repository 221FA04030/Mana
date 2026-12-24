import { useQuery } from '@tanstack/react-query';
import { apiGet, apiSend } from '../../lib/api.js';
import { savedOrWaiting } from '../../lib/toast.js';
import { useAction } from '../auth/useAuth.js';
import { t, words } from '../../i18n/t.js';

export const reviewedQuery = (kind, id) => ({
  queryKey: [kind.key, id],
  queryFn: async ({ signal }) => (await apiGet(`${kind.api}/${id}`, { signal })).data,
});
export const useReviewed = (kind, id) => useQuery(reviewedQuery(kind, id));

export const listsOf = (kind) => [[kind.list], ['promotions'], ['promotion'], ['home'], ['moderation']];

const DECIDED = words({
  approved: 'common.approvedSuccessfully',
  rejected: 'common.sentBackToItsOwner',
  hidden: 'common.hiddenSuccessfully',
});
/** An admin's answer to one item: { decision, note }. */
export const useDecision = (kind, { id, review: { version } }) =>
  useAction((body) => apiSend('PATCH', `${kind.api}/${id}/review`, { ...body, version }), {
    refresh: [[kind.key, id], ...listsOf(kind)],
    done: (_answer, { decision }) => DECIDED[decision],
  });

/** Adds a new item, or saves `item`. */
export const useSaveReviewed = (kind, item) =>
  useAction(
    (body) => (item ? apiSend('PUT', `${kind.api}/${item.id}`, body) : apiSend('POST', kind.api, body)),
    // A promotion shows only while its place or event does, so it goes stale with them.
    {
      refresh: [[kind.list], [kind.key], ['promotions'], ['promotion'], ['home'], ['search'], ['saved']],
      done: savedOrWaiting(kind.noun, t('review.savedSuccessfully')),
    },
  );
