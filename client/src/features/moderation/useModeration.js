import { apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';

/** An admin's step on anything published: mutate({ step: 'hide' | 'restore' | 'keep', note }). */
export const useModeration = (kind, id) =>
  useAction(
    ({ step, note }) =>
      apiSend('POST', `/moderation/${kind}/${id}/${step}`, note === undefined ? undefined : { note }),
    // Hiding can change any list, so whatever is on screen is asked for again.
    { refresh: [[]] },
  );
