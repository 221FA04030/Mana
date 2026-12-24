import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Fragment, useState, useSyncExternalStore } from 'react';
import { noticeSignOut } from '../features/auth/useAuth.js';
import { Toaster } from '../components/Toaster.jsx';
import { getLanguage, subscribe } from '../i18n/t.js';
import { showDone, showError } from '../lib/toast.js';
import { LocalityProvider } from './LocalityContext.jsx';

/** Retry only what a retry can fix: lost connections and server faults, once. */
const shouldRetry = (count, error) => count < 1 && (!error.status || error.status >= 500);

export function Providers({ children }) {
  const [client] = useState(() => {
    const queryCache = new QueryCache({ onError: (error) => noticeSignOut(client, error) });
    // Every change says how it went. `meta.done` is what to say; `meta.isQuiet` is for work nobody asked for.
    const mutationCache = new MutationCache({
      onSuccess: (answer, input, _context, { meta }) => showDone(meta?.done, answer, input),
      onError: (error, _input, _context, { meta }) => !meta?.isQuiet && showError(error),
    });
    const client = new QueryClient({
      queryCache,
      mutationCache,
      defaultOptions: { queries: { staleTime: 60_000, retry: shouldRetry } },
    });
    return client;
  });
  // Words are read while drawing, so a new language draws every page again. What was loaded stays.
  const language = useSyncExternalStore(subscribe, getLanguage);
  return (
    <QueryClientProvider client={client}>
      <LocalityProvider>
        <Fragment key={language}>{children}</Fragment>
      </LocalityProvider>
      <Toaster />
    </QueryClientProvider>
  );
}
