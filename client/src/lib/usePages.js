import { useInfiniteQuery } from '@tanstack/react-query';
import { apiGet } from './api.js';

/** A list the API answers page by page. `items` holds everything loaded so far, without repeats. */
export function usePages(key, path, query = {}, { enabled = true } = {}) {
  const result = useInfiniteQuery({
    queryKey: [...key, query],
    queryFn: ({ pageParam, signal }) => apiGet(path, { query: { ...query, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.hasMore ? last.meta.page + 1 : undefined),
    enabled,
  });
  // Something new at the top pushes an item onto the next page, where it would show twice.
  const all = result.data?.pages.flatMap((page) => page.data) ?? [];
  const items = [...new Map(all.map((item) => [item.id, item])).values()];
  return { ...result, items };
}
