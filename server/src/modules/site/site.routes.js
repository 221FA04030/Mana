import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import express, { Router } from 'express';
import { AppError } from '../../utils/AppError.js';
import { renderHead } from './head.js';
import { describeItem } from './itemPages.js';
import { isUnlisted, matchItem, PUBLIC_PAGES } from './pages.js';
import { buildSitemap } from './sitemap.js';

const HOUR = 60 * 60 * 1000;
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

async function describePage(path, config) {
  if (Object.hasOwn(PUBLIC_PAGES, path))
    return { status: 200, page: { ...PUBLIC_PAGES[path], isListed: true } };
  if (isUnlisted(path)) return { status: 200, page: { isListed: false } };
  const item = matchItem(path);
  if (!item) return { status: 404, page: { isListed: false } };
  try {
    return { status: 200, page: await describeItem(item, config) };
  } catch (err) {
    const isMissing = err instanceof AppError && err.status === 404;
    if (!isMissing) console.error(err);
    // The app still loads: it says what is wrong, and an owner may see what visitors cannot.
    return { status: isMissing ? 404 : 500, page: { isListed: false } };
  }
}

/** Serves the built client: every address gets the app, with its own title, description and link preview. */
export function siteRoutes({ config }) {
  const { siteDir, appOrigin, isProduction } = config;
  const template = readTemplate(siteDir);
  const router = Router();

  router.get('/robots.txt', (_req, res) => {
    const rules = isProduction ? `Allow: /\n\nSitemap: ${appOrigin}/sitemap.xml` : 'Disallow: /';
    res.type('text/plain').send(`User-agent: *\n${rules}\n`);
  });

  let sitemap = { xml: null, until: 0 };
  router.get('/sitemap.xml', async (_req, res) => {
    if (Date.now() > sitemap.until) {
      sitemap = { xml: await buildSitemap(appOrigin), until: Date.now() + HOUR };
    }
    res.set('Cache-Control', 'public, max-age=3600').type('application/xml').send(sitemap.xml);
  });

  router.get('/{*path}', async (req, res) => {
    const path = req.path.replace(/(.)\/+$/, '$1');
    const { status, page } = await describePage(path, config);
    const head = renderHead(page, appOrigin + path, appOrigin);
    // A function, because "$&" in someone's title would mean something in a replacement string.
    const html = template.replace(HEAD, () => head);
    res.status(status).set('Cache-Control', 'no-cache').type('html').send(html);
  });

  return router;
}
