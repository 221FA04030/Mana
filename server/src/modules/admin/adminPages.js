import { toPage } from '../../utils/pages.js';

/** One page of a table. Staff see how many there are in all, which members' lists do not count. */
export async function getTablePage(Model, filter, { page, sort, prepare = (query) => query }) {
  const { skip, limit, slice } = toPage(page);
  const [found, total] = await Promise.all([
    prepare(Model.find(filter, null, { strictQuery: false }))
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Model.countDocuments(filter),
  ]);
  const { docs, meta } = slice(found);
  return { docs, meta: { ...meta, total } };
}
