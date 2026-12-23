import { useSyncExternalStore } from 'react';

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

/** Says how something went. `tone` is 'success', 'error' or 'pending' (sent, and waiting for an admin). */
export function showToast(tone, text) {
  lastId += 1;
  // The same words again start over instead of piling up.
  set([...toasts.filter((toast) => toast.text !== text), { id: lastId, tone, text }].slice(-MOST));
}
export const dismissToast = (id) => set(toasts.filter((toast) => toast.id !== id));
export const clearToasts = () => set([]);
export const useToasts = () => useSyncExternalStore(subscribe, () => toasts);

const FAILED = 'Something went wrong. Please try again.';

/** Why a change failed, in the API's own words. A form shows each field's problem at the field. */
export function showError(error) {
  const isAboutFields = Object.keys(error?.fields ?? {}).length > 0;
  if (isAboutFields) showToast('error', 'Please check the details you entered.');
  else showToast('error', error?.status === undefined ? FAILED : error.message);
}

/** A change's `done`: the words for it, or a function of (answer, input) giving words, a [tone, text] pair or nothing. */
export function showDone(done, answer, input) {
  const said = typeof done === 'function' ? done(answer, input) : done;
  if (Array.isArray(said)) showToast(...said);
  else if (said) showToast('success', said);
}

/** For something saved: whether it is live, or waits for an admin, as the API says. */
export const savedOrWaiting =
  (noun, saved) =>
  ({ data }) =>
    (data.review?.status ?? data.status) === 'pending'
      ? ['pending', `Your ${noun} is submitted and waiting for admin approval.`]
      : saved;
