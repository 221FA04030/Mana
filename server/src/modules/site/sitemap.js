import { currentOnly, KINDS } from '../content/kinds.js';
import { withLiveTarget } from '../promotions/promotions.service.js';
import { escapeHtml } from './head.js';
import { PUBLIC_PAGES } from './pages.js';

/** Five kinds of these stay under the 50,000 addresses one sitemap may hold. */
const MOST_PER_KIND = 9000;
const SECTIONS = {
  listing: 'listings',
  place: 'places',
  event: 'events',
  promotion: 'offers',
  post: 'posts',
};

async function itemsOf(kind, now) {
  const { Model, live } = KINDS[kind];
  const docs = await Model.find({ status: live, ...currentOnly(kind, now) })
    .sort({ createdAt: -1 })
    .limit(MOST_PER_KIND)
    .select(kind === 'promotion' ? 'updatedAt targetType targetId' : 'updatedAt')
    .lean();
  return kind === 'promotion' ? withLiveTarget(docs) : docs;
}

/** Every page a search engine may show, with when it last changed. */
export async function buildSitemap(origin, now = new Date()) {
  const items = await Promise.all(
    Object.entries(SECTIONS).map(async ([kind, section]) =>
      (await itemsOf(kind, now)).map(({ _id, updatedAt }) => [`/${section}/${_id}`, updatedAt]),
    ),
  );
  const pages = [...Object.keys(PUBLIC_PAGES).map((path) => [path]), ...items.flat()];
  const rows = pages.map(([path, changed]) => {
    const when = changed ? `<lastmod>${changed.toISOString()}</lastmod>` : '';
    return `<url><loc>${escapeHtml(origin + path)}</loc>${when}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`;
}
