/**
 * Events & Promotions on a phone, from the form to Home's hero: the built site on the real API and its throwaway
 * sample database. `npm run build` first, then `node e2e/promotions.mjs`. Photo uploads are answered here, so
 * nothing reaches Cloudinary. Screenshots go to e2e/output/promotions/.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { SAMPLE_ADMIN } from '../server/dev/sampleData.js';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const PORT = 4193;
const SITE = `http://localhost:${PORT}`;
const OUT = at('./output/promotions/');
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const STRIP = 'main [aria-label="Slides"]';
const HERO = 'main section[aria-label="Events and promotions"]';
const PHOTOS = { event: 'kuchipudi', offer: 'garelu', ad: 'market' };
const photoFile = (name) => at(`../client/src/assets/photos/${name}-800.webp`);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name}: ${detail}`);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${detail}`}`);
}

// The server's only own requests go to Cloudinary, to delete photos. Here they go nowhere.
const NO_REQUESTS = 'data:text/javascript,globalThis.fetch=async()=>new Response("{}")';
const api = spawn(process.execPath, ['--import', NO_REQUESTS, 'dev/sampleServer.js'], {
  cwd: at('../server/'),
  env: {
    ...process.env,
    PORT: String(PORT),
    APP_ORIGIN: SITE,
    SITE_DIR: at('../client/dist'),
    TRUST_PROXY: '1',
    CLOUDINARY_CLOUD_NAME: 'local-test',
    CLOUDINARY_API_KEY: 'key',
    CLOUDINARY_API_SECRET: 'secret',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const ready = new Promise((resolve, reject) => {
  api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
  api.on('exit', (code) => reject(new Error(`the API stopped with code ${code}`)));
});

const stored = new Map(); // what was "uploaded": public id -> photo name
let choosing;
/** Answers for Cloudinary. */
async function answer(request) {
  const url = new URL(request.url());
  if (url.hostname === 'api.cloudinary.com')
    return request.respond({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
      body: '{}',
    });
  if (url.hostname !== 'res.cloudinary.com') return request.continue();
  const name = [...stored].find(([id]) => url.pathname.endsWith(id))?.[1];
  if (!name) return request.respond({ status: 404 });
  return request.respond({ status: 200, contentType: 'image/webp', body: readFileSync(photoFile(name)) });
}

let people = 0;
async function openPage(browser, login) {
  people += 1;
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const headers = { Origin: SITE, 'X-Forwarded-For': `10.0.1.${people}` };
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': headers['X-Forwarded-For'] });
  await page.setRequestInterception(true);
  page.on('request', (request) => answer(request).catch(() => {}));
  page.on('response', async (response) => {
    if (!response.url().endsWith('/uploads/sign') || !response.ok()) return;
    stored.set((await response.json()).data.fields.public_id, choosing);
  });
  page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/status of (401|404)/.test(m.text())) failures.push(`console: ${m.text()}`);
  });
  const body = login ?? {
    name: `Person ${people}`,
    email: `person${people}@example.com`,
    password: 'correct horse',
  };
  const joined = await fetch(`${SITE}/api/v1/auth/${login ? 'login' : 'register'}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!joined.ok) throw new Error(`could not sign in: ${joined.status} ${await joined.text()}`);
  const [name, value] = joined.headers.getSetCookie()[0].split(';')[0].split('=');
  await page.setCookie({ name, value, url: SITE });
  return page;
}

const go = (page, path) =>
  page.goto(path.startsWith('http') ? path : SITE + path, { waitUntil: 'networkidle0' });
const see = (page, text) =>
  page.waitForFunction((t) => document.querySelector('main')?.innerText.includes(t), { timeout: 8000 }, text);
const press = (page, name) => page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
const type = async (page, fields) => {
  // Every step is on the page from the start, so a field can be filled before its step shows.
  for (const [name, value] of Object.entries(fields))
    await page.$eval(`main form [name="${name}"]`, (box, v) => void (box.value = v), value);
};
const setBox = (page, name, value) =>
  page.$eval(`input[name="${name}"]`, (box, v) => void (box.value = v), value);
const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
/** The slides people published: not the first, of Tenali, nor the town's own photographs. */
const slides = (page) =>
  page.$$eval(`${STRIP} > [role="group"]:not([inert])`, (all) =>
    all
      .map((s) => ({ text: s.innerText, href: s.querySelector('a').getAttribute('href') }))
      .filter(({ href }) => /^\/(events|offers)\//.test(href)),
  );
const home = async (page) => {
  await go(page, '/');
  return slides(page);
};
const isFallback = async (page) => (await page.$(`${STRIP} a[href="/marketplace"]`)) !== null;
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function attach(page, kind) {
  choosing = PHOTOS[kind];
  await (await page.$('input[type="file"]')).uploadFile(photoFile(PHOTOS[kind]));
  await page.waitForSelector('button[aria-label="Remove photo 1"]');
}

/** "Create Promotion" on Events & Promotions, then the choice named. */
async function create(page, choice) {
  await go(page, '/');
  await page.tap('#sec-happening a[href="/promotions"]');
  await see(page, 'Create Promotion');
  await page.tap('main a[href="/promotions/new"]');
  await see(page, 'Create an Advertisement');
  await page.screenshot({ path: `${OUT}create.png` });
  await page.locator(`main a[href="${choice}/new"]`).click();
  await page.waitForSelector('main form [type="date"], main form [type="datetime-local"]');
}

/** From "it is waiting" to the page of the item itself, which its owner and the admins can open. */
async function openSent(page) {
  await see(page, 'waiting for admin approval');
  const [, kind, id] = /submissions\/(\w+)\/(\w+)/.exec(page.url());
  const list = { place: 'places', event: 'events', promotion: 'offers' }[kind];
  await page.goto(`${SITE}/${list}/${id}`, { waitUntil: 'networkidle0' });
  await see(page, 'Waiting for approval');
}

/** Presses each "Next: …" of a form in steps, then its last button. It ignores a press just after a step has changed. */
async function sendForm(page, last) {
  const nextOf = () =>
    page.$$eval('main form button[type="submit"]', (all) => all[0]?.innerText.trim() ?? '');
  for (let name = await nextOf(); name.startsWith('Next'); name = await nextOf()) {
    await new Promise((done) => setTimeout(done, 600));
    await press(page, name);
    await page.waitForFunction(
      (old) => document.querySelector('main form button[type="submit"]')?.innerText.trim() !== old,
      { timeout: 5000 },
      name,
    );
  }
  await new Promise((done) => setTimeout(done, 600));
  await press(page, last);
}

async function send(page, name) {
  check(`the ${name} form fits the phone`, await fits(page));
  await page.screenshot({ path: `${OUT}${name}-form.png`, fullPage: true });
  await sendForm(page, 'Send for approval');
  await openSent(page).catch(async (err) => {
    const said = await page.$$eval('main form [aria-invalid="true"], main form [role="alert"]', (all) =>
      all.map((el) => `${el.name ?? ''} ${el.parentElement.innerText} = ${el.value ?? ''}`),
    );
    throw new Error(`the ${name} form was refused: ${said.join(' | ')}`, { cause: err });
  });
  await page.screenshot({ path: `${OUT}${name}-waiting.png`, fullPage: true });
  return page.url();
}

async function approve(admin, url) {
  await go(admin, url);
  await press(admin, 'Approve');
  await see(admin, 'Admin: Live');
}

/** Drags a finger across the hero. */
async function swipe(page, by) {
  await page.bringToFront();
  const box = await page.$eval(STRIP, (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
  const session = await page.createCDPSession();
  const touch = (kind, x) =>
    session.send('Input.dispatchTouchEvent', {
      type: kind,
      touchPoints: x === undefined ? [] : [{ x, y: box.y }],
    });
  await touch('touchStart', box.x - by / 2);
  for (let i = 1; i <= 12; i += 1) {
    await touch('touchMove', box.x - by / 2 + (by * i) / 12);
    await pause(16);
  }
  await touch('touchEnd');
  await session.detach();
}

/** With four slides: moves by itself, pauses, follows a finger, goes round, plays again. */
async function checkMovement(page) {
  await go(page, '/');
  const place = () => page.$eval(STRIP, (s) => Math.round((s.scrollLeft / s.clientWidth) * 100) / 100);
  const reaches = async (n, timeout) => {
    for (const end = Date.now() + timeout; Date.now() < end; await pause(100))
      if (Math.abs((await place()) - n) < 0.02) return true;
    return false;
  };
  const step = async (name, n, timeout) => check(name, await reaches(n, timeout), String(await place()));
  await page.bringToFront();
  await step('the hero moves by itself', 1, 9000);
  await pause(200);
  const dot = await page.$$eval(`${HERO} [data-current]`, (all) =>
    all.findIndex((d) => d.dataset.current === 'true'),
  );
  check('its indicator follows', dot === 1, String(dot));
  await page.tap('button[aria-label="Pause slides"]');
  await pause(5800);
  check('the hero pauses', (await place()) === 1, String(await place()));
  await swipe(page, -220);
  await step('it follows a swipe', 2, 3000);
  await swipe(page, -220);
  await step('and the next', 3, 3000);
  await swipe(page, -220);
  await step('after the last slide comes the first', 0, 3000);
  await swipe(page, -220);
  await step('and it goes on from there', 1, 3000);
  await page.tap('button[aria-label="Play slides"]');
  await step('it plays again', 2, 14_000);
}

/** An admin ranks what is live: Home follows. `order` is the kinds of slide expected, first to last. */
async function checkAdmin(admin, visitor, ids) {
  const rank = async (path, { featured, priority, until }) => {
    await go(admin, `/admin/${path}`);
    await admin.waitForSelector('select[name="isFeatured"]');
    await admin.select('select[name="isFeatured"]', String(featured));
    await setBox(admin, 'carouselPriority', String(priority));
    await setBox(admin, 'carouselUntil', until ?? '');
    const saved = admin.waitForResponse(
      (r) => r.url().endsWith('/carousel') && r.request().method() === 'PUT',
    );
    await press(admin, 'Save carousel settings');
    check(`the admin sets ${path.split('/')[0]} to ${priority}`, (await saved).status() === 204);
  };
  const order = async () =>
    (await home(visitor)).map(({ href }) => ids.find(([, id]) => href.endsWith(id))?.[0]);
  const [event, offer] = ids.map(([, id]) => id);
  check('the newest is first until an admin says otherwise', (await order()).join() === 'ad,offer,event');
  await rank(`events/${event}`, { featured: true, priority: 80 });
  await admin.screenshot({ path: `${OUT}admin-item.png`, fullPage: true });
  let now = await order();
  check('a featured event comes first', now.join() === 'event,ad,offer', now.join());
  await rank(`offers/${offer}`, { featured: false, priority: 50 });
  now = await order();
  check('a higher priority comes before a lower one', now.join() === 'event,offer,ad', now.join());
  await rank(`offers/${offer}`, { featured: true, priority: 90, until: day(2) });
  now = await order();
  check('priority ranks what is featured', now.join() === 'offer,event,ad', now.join());

  for (const [tab, wanted] of [
    ['all', ['Sankranti Sambaralu', 'Biryani for two', 'New silk collection']],
    ['featured', ['Biryani for two', 'Sankranti Sambaralu']],
    ['ads', ['New silk collection']],
  ]) {
    await go(admin, `/admin/promotions?tab=${tab}`);
    for (const text of wanted) await see(admin, text);
    check(`the admin's ${tab} tab fits the phone`, await fits(admin));
    await admin.screenshot({ path: `${OUT}admin-${tab}.png`, fullPage: true });
  }
  await go(admin, '/admin/promotions/new');
  await see(admin, 'Create an Advertisement');
  await admin.screenshot({ path: `${OUT}admin-create.png` });
}

mkdirSync(OUT, { recursive: true });
let browser;
try {
  await ready;
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const [author, visitor, admin] = [
    await openPage(browser),
    await openPage(browser),
    await openPage(browser, SAMPLE_ADMIN),
  ];

  await home(visitor);
  check('the town shows when there is nothing to promote', await isFallback(visitor));
  await visitor.screenshot({ path: `${OUT}home-empty.png` });
  await create(author, '/events');
  await type(author, {
    name: 'Sankranti Sambaralu',
    venue: 'Kaviraja Park',
    organizer: 'Town youth club',
    phone: '9876543210',
    description: 'Rangoli, music and food stalls.',
  });
  await author.select('select[name="locality"]', 'Morrispet');
  await setBox(author, 'startsAt', `${day(3)}T17:00`);
  await setBox(author, 'endsAt', `${day(3)}T21:00`);
  await attach(author, 'event');
  const event = await send(author, 'event');
  await home(visitor);
  check('an event is hidden while it waits for approval', await isFallback(visitor));
  await go(visitor, event);
  await see(visitor, 'This event is no longer here');
  await approve(admin, event);
  const [only, ...rest] = await home(visitor);
  check(
    'an approved event is in the hero',
    /EVENT[\s\S]*Sankranti Sambaralu/i.test(only?.text) && !rest.length,
    only?.text,
  );
  await visitor.screenshot({ path: `${OUT}home-event.png` });
  await visitor.$eval(`${STRIP} a[href^="/events/"]`, (a) => a.click());
  await see(visitor, 'Town youth club');
  check('tapping it opens the event', visitor.url() === event, visitor.url());
  await visitor.screenshot({ path: `${OUT}event.png`, fullPage: true });

  await create(author, '/offers');
  await type(author, {
    title: 'Biryani for two',
    subtitle: 'Weekday lunch, dine-in only',
    businessName: 'Sai Spice',
    originalPrice: '400',
    offerPrice: '300',
    phone: '9876543210',
    address: 'Beside the bus stand',
  });
  await author.select('select[name="locality"]', 'Kothapet');
  await setBox(author, 'endsAt', day(7));
  await attach(author, 'offer');
  const offer = await send(author, 'offer');
  check('an offer is hidden while it waits', (await home(visitor)).length === 1);
  await approve(admin, offer);

  await create(author, '/ads');
  await type(author, {
    title: 'New silk collection for the festival season',
    subtitle: 'Now open on Main Road',
    businessName: 'Venkateswara Silks',
    link: 'example.com/silks',
    ctaText: 'Shop now',
  });
  await setBox(author, 'endsAt', day(7));
  await attach(author, 'ad');
  const ad = await send(author, 'ad');
  check('an advertisement is hidden while it waits', (await home(visitor)).length === 2);
  await approve(admin, ad);

  const all = await home(visitor);
  check('an approved offer and advertisement are in the hero', all.length === 3, JSON.stringify(all));
  for (const [label, url] of [
    ['Offer', offer],
    ['Ad', ad],
  ]) {
    const slide = all.find(({ href }) => url.endsWith(href));
    check(
      `the ${label} slide says what it is`,
      slide?.text.toLowerCase().startsWith(label.toLowerCase()),
      slide?.text,
    );
  }
  const drawn = await visitor.$$eval(`${STRIP} img`, (imgs) => imgs.map((img) => img.src));
  check('every slide has its photo', drawn.length === 5, String(drawn.length));
  await go(visitor, ad);
  const link = await visitor.$eval('main a[target="_blank"]', (a) => [a.innerText.trim(), a.href]);
  check(
    'the advertisement leads to its own page',
    link.join() === 'Shop now,https://example.com/silks',
    link.join(),
  );
  await visitor.screenshot({ path: `${OUT}ad.png`, fullPage: true });
  await go(visitor, offer);
  await see(visitor, '25% off');
  await visitor.screenshot({ path: `${OUT}offer.png`, fullPage: true });
  for (const [path, title] of [
    ['/events', 'Sankranti'],
    ['/offers', 'Biryani for two'],
    ['/ads', 'New silk'],
  ]) {
    await go(visitor, path);
    await see(visitor, title);
    check(`${path} lists it and fits`, await fits(visitor));
  }
  await go(visitor, '/promotions');
  await visitor.screenshot({ path: `${OUT}promotions.png`, fullPage: true });

  const idOf = (url) => url.split('/').at(-1);
  await checkAdmin(admin, visitor, [
    ['event', idOf(event)],
    ['offer', idOf(offer)],
    ['ad', idOf(ad)],
  ]);
  await checkMovement(visitor);
  for (const width of [320, 360, 390, 430, 768, 1280]) {
    const isPhone = width < 768;
    await visitor.setViewport({
      width,
      height: 844,
      isMobile: isPhone,
      hasTouch: isPhone,
      deviceScaleFactor: 1,
    });
    await home(visitor);
    const inside = await visitor.$$eval(`${STRIP} > [role="group"] a > span`, (shades) =>
      shades.every((shade) => {
        const box = shade.getBoundingClientRect();
        const parts = [...shade.children].map((el) => el.getBoundingClientRect());
        const [badge, title] = parts;
        return (
          parts.every((r) => r.top >= box.top && r.bottom <= box.bottom) && badge.bottom <= title.top + 1
        );
      }),
    );
    check(`the words fit the slides at ${width}`, inside && (await fits(visitor)));
    await visitor.screenshot({ path: `${OUT}home-${width}.png` });
  }
  await visitor.setViewport({
    width: 390,
    height: 844,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });

  await go(author, ad);
  await press(author, 'Delete');
  await press(author, 'Yes, delete');
  await author.waitForFunction(() => location.pathname === '/activity');
  check('a deleted advertisement leaves the hero', (await home(visitor)).length === 2);
  await go(admin, offer);
  await press(admin, 'Hide it');
  await admin.waitForSelector('input[name="note"], textarea[name="note"]');
  await admin.type('[name="note"]', 'The shop is closed');
  await press(admin, 'Hide it');
  await see(admin, 'Admin: Hidden');
  check('a hidden offer leaves the hero', (await home(visitor)).length === 1);
  await go(author, event);
  await press(author, 'Delete');
  await press(author, 'Yes, delete');
  await author.waitForFunction(() => location.pathname === '/activity');
  await home(visitor);
  check('Gandhi Chowk is back when nothing is left', await isFallback(visitor));
} catch (err) {
  failures.push(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  api.kill();
}
console.log(`${passed} checks passed, ${failures.length} failed`);
failures.forEach((f) => console.log(`FAIL ${f}`));
process.exit(failures.length ? 1 : 0);
