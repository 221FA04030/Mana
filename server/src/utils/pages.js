import { z } from 'zod';

const PAGE_SIZE = 20;
export const pageField = { page: z.coerce.number().int().min(1).max(500).default(1) };

/** One page of a query, plus whether another follows (asks for one extra record instead of counting them all). */
export async function getPage(query, page, size = PAGE_SIZE) {
  const docs = await query
    .skip((page - 1) * size)
    .limit(size + 1)
    .lean();
  return { docs: docs.slice(0, size), meta: { page, hasMore: docs.length > size } };
}
