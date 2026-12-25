import { apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';
import { t, words } from '../../i18n/t.js';

const SAID = words({
  open: 'jobs.theJobIsOpenAgain',
  closed: 'jobs.theJobIsClosed',
  filled: 'jobs.theJobIsMarkedAs',
});

/** Closes the owner's job, marks it as filled, or opens it again. */
export const useJobState = (id) =>
  useAction((state) => apiSend('PATCH', `/jobs/${id}/state`, { state }), {
    refresh: [['job', id], ['jobs'], ['search'], ['saved']],
    done: (_answer, state) => SAID[state],
  });

export const useApply = (id) =>
  useAction((body) => apiSend('POST', `/jobs/${id}/applications`, body), {
    refresh: [['job', id]],
    done: t('jobs.yourApplicationIsSent'),
  });

export const useWithdraw = (id) =>
  useAction(() => apiSend('DELETE', `/jobs/${id}/applications/mine`), {
    refresh: [['job', id]],
    done: t('jobs.yourApplicationIsDeleted'),
  });
