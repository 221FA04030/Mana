import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { noticeSignOut } from '../features/auth/useAuth.js';
import { LocalityProvider } from './LocalityContext.jsx';

/** Retry only what a retry can fix: lost connections and server faults, once. */
const shouldRetry = (count, error) => count < 1 && (!error.status || error.status >= 500);

export function Providers({ children }) {
  const [client] = useState(() => {
    const queryCache = new QueryCache({ onError: (error) => noticeSignOut(client, error) });
    const client = new QueryClient({
      queryCache,
      defaultOptions: { queries: { staleTime: 60_000, retry: shouldRetry } },
    });
    return client;
  });
  return (
    <QueryClientProvider client={client}>
      <LocalityProvider>{children}</LocalityProvider>
    </QueryClientProvider>
  );
}
