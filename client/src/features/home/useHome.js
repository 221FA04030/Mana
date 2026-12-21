import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocality } from '../../app/LocalityContext.jsx';
import { ALL_TENALI } from '../../config/localities.js';
import { apiGet } from '../../lib/api.js';

const LISTS = 'banners community marketplace rides homes food stays events services businesses offers'.split(
  ' ',
);

/** Everything Home shows, in one request. Every list is always present, so sections need no checks. */
export function useHome() {
  const { locality } = useLocality();
  return useQuery({
    queryKey: ['home', locality],
    queryFn: async ({ signal }) => {
      const query = { locality: locality === ALL_TENALI ? undefined : locality };
      const { data } = await apiGet('/home', { query, signal });
      return Object.fromEntries(LISTS.map((name) => [name, data?.[name] ?? []]));
    },
    placeholderData: keepPreviousData, // changing locality keeps the page still while the new lists load
  });
}
