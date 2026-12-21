const NAME = 'Mana Tenali';
const LONGEST = 155;
const DEFAULT_TITLE = 'Mana Tenali: everything local in Tenali';
const DEFAULT_DESCRIPTION =
  'Community, buy and sell, rentals, food, stays, events, services and local offers in Tenali, Andhra Pradesh.';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ENTITIES[c]);

function shorten(text) {
  const line = text.replace(/\s+/g, ' ').trim();
  if (line.length <= LONGEST) return line;
  const cut = line.slice(0, LONGEST);
  return `${cut.slice(0, cut.lastIndexOf(' ') + 1 || LONGEST).trim()}…`;
}

/** Inside a script element only "<" could end it early. */
const toJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** The page's title, description, link preview and structured data. Everything people wrote is escaped here. */
export function renderHead({ title, description, image, data, isListed }, url, origin) {
  const fullTitle = title ? `${title} · ${NAME}` : DEFAULT_TITLE;
  const summary = shorten(description || DEFAULT_DESCRIPTION);
  const meta = (key, name, content) => `<meta ${key}="${name}" content="${escapeHtml(content)}" />`;
  return [
    `<title>${escapeHtml(fullTitle)}</title>`,
    meta('name', 'description', summary),
    isListed ? `<link rel="canonical" href="${escapeHtml(url)}" />` : meta('name', 'robots', 'noindex'),
    meta('property', 'og:site_name', NAME),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:title', title || DEFAULT_TITLE),
    meta('property', 'og:description', summary),
    meta('property', 'og:url', url),
    meta('property', 'og:image', image ?? `${origin}/share.png`),
    meta('name', 'twitter:card', 'summary_large_image'),
    data &&
      `<script type="application/ld+json">${toJson({ '@context': 'https://schema.org', ...data, url })}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');
}
