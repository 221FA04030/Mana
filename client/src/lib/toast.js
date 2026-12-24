import { useSyncExternalStore } from 'react';
import { t } from '../i18n/t.js';

/** The messages on show, newest last. Kept outside React so that any code can add one. */
let toasts = [];
let lastId = 0;
const listeners = new Set();

function set(next) {
  toasts = next;
  listeners.forEach((listener) => listener());
}
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const MOST = 3;

/**
 * Says how something went. `tone` is 'success', 'error', 'warning', 'info' or 'pending' (sent, and waiting for an
 * admin); `about` is an optional line under the words.
 */
export function showToast(tone, text, about) {
  lastId += 1;
  // The same words again start over instead of piling up.
  set(
    [
      ...toasts.filter((toast) => toast.text !== text || toast.about !== about),
      { id: lastId, tone, text, about },
    ].slice(-MOST),
  );
}
export const dismissToast = (id) => set(toasts.filter((toast) => toast.id !== id));
export const clearToasts = () => set([]);
export const useToasts = () => useSyncExternalStore(subscribe, () => toasts);

/** Why a change failed, in the API's own words. A form shows each field's problem at the field. */
export function showError(error) {
  if (Object.keys(error?.fields ?? {}).length > 0) {
    showToast('warning', t('common.pleaseCheckTheDetailsYou'));
    return;
  }
  const why = error?.status === undefined ? t('common.pleaseTryAgain') : error.message;
  const failed = t('common.somethingWentWrong');
  showToast('error', failed, why.replace(`${failed}. `, ''));
}

/** A change's `done`: the words for it, or a function of (answer, input) giving words, [tone, text, about] or nothing. */
export function showDone(done, answer, input) {
  const said = typeof done === 'function' ? done(answer, input) : done;
  if (Array.isArray(said)) showToast(...said);
  else if (said) showToast('success', said);
}

/** For something saved: `saved` (as `done` takes it) when it is live, or that it waits for an admin, as the API says. */
export const savedOrWaiting =
  (noun, saved) =>
  ({ data }) =>
    (data.review?.status ?? data.status) === 'pending'
      ? ['pending', t('common.yourNounIsSubmitted', { noun }), t('common.itIsWaitingForAdmin')]
      : saved;
