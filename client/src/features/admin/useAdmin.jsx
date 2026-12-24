import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Field, FormError } from '../../components/Field.jsx';
import { apiGet, apiSend } from '../../lib/api.js';
import { noticeSignOut } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

/** Reads from the admin API. The whole `{ data, meta }` body is the result. */
export const useAdmin = (path, query = {}, options = {}) =>
  useQuery({
    queryKey: ['admin', path, query],
    queryFn: ({ signal }) => apiGet(`/admin${path}`, { query, signal }),
    staleTime: 0,
    ...options,
  });

const ConfirmContext = createContext(null);

function PasswordDialog({ onDone }) {
  const confirm = useMutation({ mutationFn: (password) => apiSend('POST', '/auth/confirm', { password }) });
  function onSubmit(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get('password');
    confirm.mutate(password, { onSuccess: () => onDone(true) });
  }
  return (
    <Dialog title={t('admin.confirmItsYou')} onClose={() => onDone(false)}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <p className="text-body text-ink-muted">{t('admin.youSignedInAWhile')}</p>
        <Field
          label={t('admin.yourPassword')}
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          error={confirm.error?.fields?.password}
        />
        <FormError error={confirm.error} />
        <Button type="submit" size="lg" isBusy={confirm.isPending}>
          {t('admin.confirm')}
        </Button>
      </form>
    </Dialog>
  );
}

/** Asks for the password when the API wants proof of who is at the keyboard, then lets the change go on. */
export function ConfirmProvider({ children }) {
  const [isAsking, setAsking] = useState(false);
  const answer = useRef(null);
  const ask = useCallback(
    () =>
      new Promise((resolve) => {
        answer.current = resolve;
        setAsking(true);
      }),
    [],
  );
  function done(isConfirmed) {
    setAsking(false);
    answer.current(isConfirmed);
  }
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {isAsking && <PasswordDialog onDone={done} />}
    </ConfirmContext.Provider>
  );
}

/** A change made on the admin pages; `done` is what to say when it worked. Everything shown may depend on it, so everything open is read again. */
export function useAdminAction(send, done = t('common.updatedSuccessfully')) {
  const client = useQueryClient();
  const ask = useContext(ConfirmContext);
  return useMutation({
    meta: { done },
    mutationFn: async (input) => {
      try {
        return await send(input);
      } catch (error) {
        if (error.code === 'confirm_needed' && (await ask())) return send(input);
        throw error;
      }
    },
    // Not waited for: what the page does next (closing a dialog, leaving) should not hang on it.
    onSuccess: () => void client.invalidateQueries(),
    onError: (error) => noticeSignOut(client, error),
  });
}

/** A list's filters and page, kept in the address so it can be shared and Back works. Changing a filter starts at page 1. */
export function useListQuery(names) {
  const [params, setParams] = useSearchParams();
  const text = params.toString();
  const values = useMemo(() => {
    const all = new URLSearchParams(text);
    return Object.fromEntries(
      [...names, 'page'].flatMap((name) => (all.get(name) ? [[name, all.get(name)]] : [])),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `names` is a constant list in every caller
  }, [text]);
  const set = (changes) => {
    const next = { ...values, page: undefined, ...changes };
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)));
  };
  return [values, set];
}
