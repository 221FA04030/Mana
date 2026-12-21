import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { LocalityProvider } from './LocalityContext.jsx';

/** Retry only what a retry can fix: lost connections and server faults, once. */
const shouldRetry = (count, error) => count < 1 && (!error.status || error.status >= 500);

export function Providers({ children }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: shouldRetry } } }),
  );
  return (
    <QueryClientProvider client={client}>
      <LocalityProvider>{children}</LocalityProvider>
    </QueryClientProvider>
  );
}
