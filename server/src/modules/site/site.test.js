import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { browser, ORIGIN, signUp, useDatabase } from '../../../test/helpers.js';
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
  it('gives each its own title, description and address', async () => {
    const page = await html('/bikes?q=activa');
    expect(page).toContain('<title>Bike Rentals · Mana Tenali</title>');
    expect(page).toContain(`<link rel="canonical" href="${ORIGIN}/bikes" />`);
    expect(page).toContain(`content="${ORIGIN}/share.png"`);
    expect(page).toContain('<div id="root">');
    expect(page).not.toContain('noindex');
  });

  it('describes a listing, without its phone number and without trusting its words', async () => {
    const { table } = await content();
    const page = await html(`/listings/${table.id}`);
    expect(page).toContain('₹3,500 · Kothapet');
    expect(page).toContain('"@type":"Product"');
    expect(page).toContain('&lt;script&gt;alert(&quot;$&amp;&quot;)');
    expect(page.match(/<script/g)).toHaveLength(1);
    expect(page).not.toContain('9876543210');
  });

  it('describes places and events for search engines', async () => {
    const { shop, fair } = await content();
    expect(await html(`/places/${shop.id}`)).toContain('"@type":"Restaurant"');
    expect(await html(`/events/${fair.id}`)).toContain(`"startDate":"${fair.startsAt.toISOString()}"`);
    await fair.updateOne({ startsAt: hour(-3), endsAt: hour(-1) });
    expect(await html(`/events/${fair.id}`)).toContain('noindex');
  });

  it('answers 404 for what is gone or waiting, still with the app', async () => {
    const { shop } = await content();
    await shop.updateOne({ status: 'pending' });
    for (const path of [`/places/${shop.id}`, '/nope', '/posts/64b000000000000000000000']) {
      const page = await html(path, 404);
      expect(page).toContain('noindex');
      expect(page).not.toContain('Ravi');
      expect(page).toContain('<div id="root">');
    }
  });

  it.each(['/profile', '/search?q=x', '/login', '/listings/new'])('keeps %s out of search', async (path) => {
    expect(await html(path)).toContain('noindex');
  });

  it("keeps people's own pages out of search", async () => {
    const { id } = await signUp();
    expect(await html(`/people/${id}`)).toContain('noindex');
  });
});

describe('files', () => {
  it('keeps built files for good, but asks for pages again', async () => {
    const file = await visit('/assets/app-1a2b.js').expect(200);
    expect(file.headers['cache-control']).toContain('immutable');
    expect((await visit('/')).headers['cache-control']).toBe('no-cache');
  });

  it('lists what visitors can see in the sitemap', async () => {
    const { table, shop, fair } = await content();
    await shop.updateOne({ status: 'hidden' });
    const { text } = await visit('/sitemap.xml').expect(200);
    expect(text).toContain(`<loc>${ORIGIN}/listings/${table.id}</loc>`);
    expect(text).toContain(`/events/${fair.id}`);
    expect(text).toContain(`<loc>${ORIGIN}/street-food</loc>`);
    expect(text).not.toContain(shop.id);
  });

  it('invites search engines only in production', async () => {
    expect((await visit('/robots.txt')).text).toContain('Disallow: /');
    expect((await visit('/robots.txt', { isProduction: true })).text).toContain(`${ORIGIN}/sitemap.xml`);
  });

  it('still answers unknown API addresses as JSON', async () => {
    const res = await visit('/api/v1/nope').expect(404);
    expect(res.body.error.code).toBeTruthy();
    expect(res.headers['cache-control']).toBe('private, no-cache');
  });

  it('allows only the outside addresses it uses', async () => {
    const policy = (await visit('/')).headers['content-security-policy'];
    expect(policy).toContain("script-src 'self' https://accounts.google.com/gsi/client;");
    expect(policy).toContain('https://api.cloudinary.com');
  });
});
