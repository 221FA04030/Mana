import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../lib/api.js';

/**
 * What the top of Home shows: advertisements, offers and events, or photographs of Tenali. Its key starts with "home", so whatever refreshes
 * Home refreshes this. Asked for again every few minutes, so that what has ended leaves an open page too.
 */
export const useHero = () =>
  useQuery({
    queryKey: ['home', { part: 'hero' }],
    queryFn: async ({ signal }) => (await apiGet('/hero', { signal })).data ?? [],
    refetchInterval: 5 * 60_000,
  });
