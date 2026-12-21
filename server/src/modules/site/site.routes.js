import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import express, { Router } from 'express';
import { escapeHtml, renderHead } from './head.js';
import { FRONT_DOOR, isAppPage } from './pages.js';

const HEAD = /<!-- head -->[\s\S]*<!-- \/head -->/;

/** The built client's own files. Those in assets/ have their content in their name, so they never change. */
export const siteFiles = (siteDir) =>
  express.static(siteDir, {
    index: false,
    setHeaders: (res, path) => {
      const isHashed = path.startsWith(join(siteDir, 'assets'));
      res.set('Cache-Control', isHashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
    },
  });

function readTemplate(siteDir) {
  const html = readFileSync(join(siteDir, 'index.html'), 'utf8');
  if (!HEAD.test(html)) throw new Error('The built index.html has no <!-- head --> part.');
  return html;
}

/** Every page gets the site's own head: the content behind it is for signed-in members only. */
function describePage(path) {
  if (path === FRONT_DOOR) return { status: 200, page: { isListed: true } };
  return { status: isAppPage(path) ? 200 : 404, page: { isListed: false } };
}

const sitemapOf = (origin) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>${escapeHtml(origin + FRONT_DOOR)}</loc></url>\n</urlset>\n`;

/**
 * What search engines ask for. Always served, also when another host (Vercel) has the website and passes
 * these two addresses on to this server.
 */
export function searchEngineRoutes({ config }) {
  const { appOrigin, isProduction } = config;
  const router = Router();

  router.get('/robots.txt', (_req, res) => {
    const rules = isProduction ? `Allow: /\n\nSitemap: ${appOrigin}/sitemap.xml` : 'Disallow: /';
    res.type('text/plain').send(`User-agent: *\n${rules}\n`);
  });

  const sitemap = sitemapOf(appOrigin);
  router.get('/sitemap.xml', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600').type('application/xml').send(sitemap);
  });

  return router;
}

/** Serves the built client: every address gets the app, which shows visitors the sign-in page. */
export function siteRoutes({ config }) {
  const { siteDir, appOrigin } = config;
  const template = readTemplate(siteDir);
  const router = Router();

  router.get('/{*path}', (req, res) => {
    const path = req.path.replace(/(.)\/+$/, '$1');
    const { status, page } = describePage(path);
    const head = renderHead(page, appOrigin + path, appOrigin);
    // A function, because "$&" in someone's title would mean something in a replacement string.
    const html = template.replace(HEAD, () => head);
    res.status(status).set('Cache-Control', 'no-cache').type('html').send(html);
  });

  return router;
}
