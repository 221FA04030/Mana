import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { findProblems } from './problems.js';
import { safeNext } from './safeNext.js';
import { post, useAccountChange } from './useAuth.js';

/**
 * What the sign-in and register forms share: checking `names`, sending `toBody(values)` to `path`, showing each
 * problem at its field, Google, and where to go afterwards.
 */
export function useAuthForm({ path, names, toBody }) {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const account = useAccountChange(post(path));
  const google = useAccountChange(post('/auth/google'));
  const [problems, setProblems] = useState({}); // by field: found here, or by the server

  function onSubmit(event) {
    event.preventDefault();
    google.reset();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const show = (found) => {
      setProblems(found);
      const first = Object.keys(found)[0];
      form.querySelector(`[name="${first}"]`)?.focus();
    };
    const found = findProblems(values, names);
    show(found);
    if (Object.keys(found).length) account.reset();
    else account.mutate(toBody(values), { onError: ({ fields }) => show(fields ?? {}) });
  }

  /** Correcting a field takes its message away. */
  const onInput = ({ target }) =>
    problems[target.name] && setProblems({ ...problems, [target.name]: undefined });

  function startAgain() {
    account.reset();
    google.reset();
    setProblems({});
  }

  return {
    next,
    keepNext: next === '/' ? '' : `?next=${encodeURIComponent(next)}`,
    problems,
    error: account.error ?? google.error,
    isSending: account.isPending,
    isBusy: account.isPending || google.isPending,
    form: { onSubmit, onInput },
    startAgain,
    onGoogle(credential) {
      startAgain();
      google.mutate({ credential });
    },
  };
}
