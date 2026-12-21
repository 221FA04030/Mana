import { z } from 'zod';

const PAGE_SIZE = 20;
export const pageField = { page: z.coerce.number().int().min(1).max(500).default(1) };

/** Asks for one extra record to learn whether another page follows, instead of counting them all. */
export const toPage = (page, size = PAGE_SIZE) => ({
  skip: (page - 1) * size,
  limit: size + 1,
  slice: (docs) => ({ docs: docs.slice(0, size), meta: { page, hasMore: docs.length > size } }),
});

/** One page of a query. */
export async function getPage(query, page) {
  const { skip, limit, slice } = toPage(page);
  return slice(await query.skip(skip).limit(limit).lean());
}
