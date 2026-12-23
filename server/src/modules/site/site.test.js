import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { browser, member, ORIGIN, signUp, useDatabase } from '../../../test/helpers.js';
import { Event } from '../events/event.model.js';
import { Product } from '../listings/listing.model.js';
import { Place } from '../places/place.model.js';

useDatabase();
let siteDir;
beforeAll(() => {
  siteDir = mkdtempSync(join(tmpdir(), 'mana-site-'));
  mkdirSync(join(siteDir, 'assets'));
  writeFileSync(join(siteDir, 'assets', 'app-1a2b.js'), 'console.log(1)');
  writeFileSync(
    join(siteDir, 'index.html'),
    '<head><!-- head --><title>x</title><!-- /head --></head><div id="root">',
  );
});
afterAll(() => rmSync(siteDir, { recursive: true }));

const visit = (path, extra) => browser({ siteDir, ...extra }).get(path);
const html = async (path, status = 200) => (await visit(path).expect(status)).text;
const hour = (n) => new Date(Date.now() + n * 3_600_000);

async function content() {
  const { id: ownerId } = await signUp();
  const base = { ownerId, locality: 'Kothapet' };
  const [table, shop, fair] = await Promise.all([
    Product.create({
      ...base,
      title: '</script><script>alert("$&")</script>',
      price: 3500,
      phone: '+919876543210',
      condition: 'good',
    }),
    Place.create({ ...base, type: 'restaurant', name: "Ravi's", category: 'Andhra', status: 'approved' }),
    Event.create({
      ...base,
      name: 'Fair',
      venue: 'Park',
      startsAt: hour(1),
      endsAt: hour(3),
      status: 'approved',
    }),
  ]);
  return { table, shop, fair };
}

describe('the pages', () => {
  it('lets search engines find only the front door, which shows the sign-in page', async () => {
    const page = await html('/');
    expect(page).toContain('<title>Mana Tenali: everything local in Tenali</title>');
    expect(page).toContain(`<link rel="canonical" href="${ORIGIN}/" />`);
    expect(page).toContain(`content="${ORIGIN}/share.png"`);
    expect(page).toContain('<div id="root">');
    expect(page).not.toContain('noindex');
  });

  it("tells visitors nothing about members' content, not even in link previews", async () => {
    const { table, shop, fair } = await content();
    for (const path of [
      `/listings/${table.id}`,
      `/places/${shop.id}`,
      `/events/${fair.id}`,
      '/bikes?q=x',
      '/rentals?type=car',
      '/rentals/new',
    ]) {
      const page = await html(path);
      expect(page).toContain('<title>Mana Tenali: everything local in Tenali</title>');
      expect(page).toContain('noindex');
      expect(page).not.toMatch(/Ravi|Fair|3,500|alert|ld\+json/);
      expect(page).toContain('<div id="root">');
    }
  });

  it('answers 404 for addresses the app does not have, still with the app', async () => {
    for (const path of ['/nope', '/listings/not-an-id']) {
      const page = await html(path, 404);
      expect(page).toContain('noindex');
      expect(page).toContain('<div id="root">');
    }
  });

  it.each([
    '/profile',
    '/profile/security',
    '/search?q=x',
    '/login',
    '/signup',
    '/forgot-password',
    '/listings/new',
    '/help',
    '/about',
    '/submissions/place/0123456789abcdef01234567',
  ])('keeps %s out of search', async (path) => {
    expect(await html(path)).toContain('noindex');
  });
});

describe('files', () => {
  it('keeps built files for good, but asks for pages again', async () => {
    const file = await visit('/assets/app-1a2b.js').expect(200);
    expect(file.headers['cache-control']).toContain('immutable');
    expect((await visit('/')).headers['cache-control']).toBe('no-cache');
  });

  it('lists only the front door in the sitemap', async () => {
    const { table } = await content();
    const { text } = await visit('/sitemap.xml').expect(200);
    expect(text.match(/<loc>/g)).toHaveLength(1);
    expect(text).toContain(`<loc>${ORIGIN}/</loc>`);
    expect(text).not.toContain(table.id);
  });

  it('invites search engines only in production', async () => {
    expect((await visit('/robots.txt')).text).toContain('Disallow: /');
    expect((await visit('/robots.txt', { isProduction: true })).text).toContain(`${ORIGIN}/sitemap.xml`);
  });

  it('answers search engines also as an API only, when Vercel has the website', async () => {
    const apiOnly = browser({ isProduction: true }); // no siteDir
    expect((await apiOnly.get('/robots.txt').expect(200)).text).toContain('Allow: /');
    expect((await apiOnly.get('/sitemap.xml').expect(200)).text).toContain(`<loc>${ORIGIN}/</loc>`);
    await apiOnly.get('/places').expect(404); // pages are Vercel's
  });

  it('still answers unknown API addresses as JSON', async () => {
    const res = await (await member({ siteDir })).get('/api/v1/nope').expect(404);
    expect(res.body.error.code).toBeTruthy();
    expect(res.headers['cache-control']).toBe('private, no-cache');
  });

  it('allows only the outside addresses it uses', async () => {
    const policy = (await visit('/')).headers['content-security-policy'];
    expect(policy).toContain("script-src 'self' https://accounts.google.com/gsi/client;");
    expect(policy).toContain('https://api.cloudinary.com');
  });
});
