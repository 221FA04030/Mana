/**
 * Browser checks against the real API on its throwaway sample database (server/dev/sampleServer.js).
 * Starts and stops its own servers. CHROME_PATH overrides the browser. Screenshots go to e2e/output/.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { SAMPLE_ADMIN } from '../server/dev/sampleData.js';

/** `node e2e/home.mjs pages`, `phone` or `flows` runs one part, on ports of its own; no argument runs them all. */
const part = process.argv[2];
const offset = ['pages', 'phone', 'flows'].indexOf(part) + 1;
const PORT = 5190 + offset * 10;
const API_PORT = 4190 + offset * 10;
const URL_ = `http://localhost:${PORT}`;
const OUT = fileURLToPath(new URL('./output/', import.meta.url));
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1440];
const PATHS = [
  '/',
  '/community',
  '/community/new',
  '/marketplace?q=e&sort=price_low',
  '/rentals',
  '/rentals?type=bike',
  '/rentals?type=car&minSeats=5',
  '/rentals/new',
  '/houses',
  '/street-food',
  '/restaurants?q=biryani',
  '/hotels',
  '/services',
  '/businesses',
  '/places/new',
  '/events',
  '/events/new',
  '/offers',
  '/offers/new',
  '/ads',
  '/ads/new',
  '/promotions',
  '/promotions/new',
  '/explore',
  '/search?q=rent',
  '/notifications',
  '/activity',
  '/profile',
  '/profile/edit',
  '/profile/security',
  '/profile/permissions',
  '/photo-credits',
  '/nope',
];

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
}

let visitors = 0;
const contexts = [];
/** Closes every visitor opened so far, so finished pages stop holding Chrome's resources. */
const closeVisitors = () => Promise.all(contexts.splice(0).map((c) => c.close()));

/**
 * A new visitor with their own cookies. Everything but signing in is for members, so `member` (the
 * default) first creates an account for them through the API, the way the sign-up form would.
 */
async function openPage(browser, width, { reduced = false, expected = 0, member = true } = {}) {
  const context = await browser.createBrowserContext();
  contexts.push(context);
  const page = await context.newPage();
  await page.setViewport({ width, height: 844 });
  // Each visitor has their own address, so the API's per-address limits stay on and count as in real life.
  visitors += 1;
  const number = visitors;
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.0.0.${number}` });
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.on('console', (m) => {
    // Chrome logs every refused request; `expected` is the status a check causes on purpose.
    if (m.type() !== 'error' || (expected && m.text().includes(`status of ${expected}`))) return;
    failures.push(`console error at ${width}: ${m.text()}`);
  });
  page.on('pageerror', (e) => failures.push(`page error at ${width}: ${e.message}`));
  page.on('requestfailed', (request) => {
    // React's development double-mount cancels its first request; the second one is the real one.
    const reason = request.failure()?.errorText;
    if (reason !== 'net::ERR_ABORTED')
      failures.push(`request failed at ${width}: ${request.url()} ${reason}`);
  });
  if (member) {
    const joined = await fetch(`${URL_}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: URL_, 'X-Forwarded-For': `10.0.0.${number}` },
      body: JSON.stringify({
        name: `Visitor ${number}`,
        email: `visitor${number}@example.com`,
        password: 'correct horse',
      }),
    });
    if (joined.status !== 201) failures.push(`visitor ${number} could not sign up: ${joined.status}`);
    const [name, value] = joined.headers.getSetCookie()[0].split(';')[0].split('=');
    await page.setCookie({ name, value, url: URL_ });
  }
  return page;
}

async function checkScroll(page, name) {
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  check(`no sideways scroll ${name}`, scroll <= client, `${scroll} > ${client}`);
}

/** The first link on a page to a real item. */
const LISTING_LINK = 'main a[href^="/listings/"]:not([href*="new"])';
const PLACE_LINK = 'main a[href^="/places/"]:not([href*="new"])';
const ITEM_LINKS = [
  ['/community', 'main a[href^="/posts/"]'],
  ['/houses', LISTING_LINK],
  ['/community', 'main a[href^="/people/"]'],
  ['/restaurants', PLACE_LINK],
  ['/events', 'main a[href^="/events/"]:not([href*="new"])'],
  ['/offers', 'main a[href^="/offers/"]:not([href*="new"])'],
];

/** Opens every page once and resizes it through `widths`, so each width is checked without loading again. */
async function checkWidths(browser, widths) {
  const page = await openPage(browser, widths[0]);
  const atEach = async (name, extra) => {
    for (const width of widths) {
      await page.setViewport({ width, height: 844 });
      await checkScroll(page, `${name} @${width}`);
      await extra?.(width);
    }
  };
  for (const path of PATHS) {
    await page.goto(URL_ + path, { waitUntil: 'networkidle0' });
    await atEach(path);
  }
  for (const [from, link] of ITEM_LINKS) {
    await page.goto(URL_ + from, { waitUntil: 'networkidle0' });
    const href = await page.$eval(link, (a) => a.getAttribute('href'));
    await page.goto(URL_ + href, { waitUntil: 'networkidle0' });
    const name = href.split('/')[1];
    check(`opens ${name}`, (await page.$$('main h1')).length === 1);
    await atEach(name, (width) => page.screenshot({ path: `${OUT}${name}-${width}.png` }));
  }
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  await atEach('Home', async (width) => {
    const navs = await page.$$eval(
      'nav[aria-label="Main"]',
      (all) => all.filter((n) => n.offsetParent || n.offsetHeight).length,
    );
    check(`one main navigation @${width}`, navs === 1, String(navs));
    await page.screenshot({ path: `${OUT}home-${width}.png`, fullPage: true });
  });
}

async function checkBehaviour(browser) {
  const page = await openPage(browser, 390, { reduced: true });
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  const shortcuts = await page.$$eval('#sec-services li a', (all) => all.map((a) => a.getAttribute('href')));
  check('8 services', shortcuts.length === 8, String(shortcuts.length));
  check(
    'every service opens a page',
    shortcuts.every((href) => /^\/[a-z-]+(\?type=(bike|car))?$/.test(href)),
    shortcuts.join(' '),
  );
  check(
    'the hero shows the town when there is nothing to promote',
    (
      await page.$$(
        'main [aria-label="Slides"] > :not([inert]) a:is([href="/marketplace"], [href="/restaurants"])',
      )
    ).length === 2,
  );

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('header button:has(+ dialog[aria-labelledby="locality-title"])');
  await page.waitForSelector('dialog[open]');
  await page.screenshot({ path: `${OUT}locality.png` });
  await page.evaluate(() =>
    [...document.querySelectorAll('dialog button')].find((b) => b.textContent === 'Kothapet').click(),
  );
  await page.waitForFunction(
    () => document.querySelector('#sec-happening li:last-child p')?.textContent === 'Kothapet',
    { timeout: 5000 },
  );
  check('locality brings what is near first', true);
}

/** Drags a finger across the middle of something, as on a phone. */
async function swipe(page, selector, by) {
  const box = await page.$eval(selector, (el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
  await page.bringToFront();
  const session = await page.createCDPSession();
  const touch = (type, x) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: box.y }] });
  const STEPS = 12;
  await touch('touchStart', box.x - by / 2);
  for (let i = 1; i <= STEPS; i += 1) {
    await touch('touchMove', box.x - by / 2 + (by * i) / STEPS);
    await pause(16);
  }
  await touch('touchEnd');
  await session.detach();
}

/** The three cards and the bar. The hero has its own checks in promotions.mjs. */
async function checkPhone(browser) {
  const page = await openPage(browser, 320);
  await page.setViewport({ width: 320, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  const rail = '#sec-happening ul';
  await page.$eval(rail, (el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await pause(300);
  const before = await page.evaluate(() => window.scrollY);
  await swipe(page, rail, -200);
  await pause(600);
  const moved = await page.$eval(rail, (el) => el.scrollLeft);
  check('cards move sideways under a finger', moved > 30, String(moved));
  const after = await page.evaluate(() => window.scrollY);
  check('and the page stays where it is', Math.abs(after - before) < 2, `${before} ${after}`);

  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await pause(300);
  const gap = await page.evaluate(() => {
    const bar = document.querySelector('nav[aria-label="Main"].fixed > div').getBoundingClientRect();
    return bar.top - document.querySelector('#sec-businesses').getBoundingClientRect().bottom;
  });
  check('the bar never covers the end of the page', gap > 0, `${gap}px`);
  await page.tap('a[aria-label="Create post"]');
  await page.waitForSelector('textarea[name="text"]');
  check('Create opens the post form', page.url().endsWith('/community/new'), page.url());
}

/** Type into a field found by its label. */
const fill = async (page, label, value) =>
  page.locator(`::-p-aria([name="${label}"][role="textbox"])`).fill(value);
const press = (page, name) => page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
const see = (page, text) =>
  page.waitForFunction((t) => document.querySelector('main')?.innerText.includes(t), { timeout: 8000 }, text);

/** A new person: sign up, change details, reload, sign out, sign back in. */
async function checkAccount(browser) {
  const page = await openPage(browser, 390, { member: false });
  for (const path of ['/', '/explore', '/activity']) {
    await page.goto(URL_ + path, { waitUntil: 'networkidle0' });
    check(`visitors are asked to sign in at ${path}`, new URL(page.url()).pathname === '/login', page.url());
  }
  for (const path of ['/login', '/signup', '/forgot-password']) {
    await page.goto(URL_ + path, { waitUntil: 'networkidle0' });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewport({ width, height: 844 });
      await checkScroll(page, `${path} @${width}`);
    }
  }
  await page.setViewport({ width: 390, height: 844 });
  await page.screenshot({ path: `${OUT}login.png` });
  await page.goto(`${URL_}/activity`, { waitUntil: 'networkidle0' });
  await page.$eval('main a[href^="/signup"]', (a) => a.click());
  await page.waitForSelector('input[name="name"]');
  await page.screenshot({ path: `${OUT}signup.png` });
  await fillRegister(page, 'Ravi Teja', 'ravi@example.com');
  await see(page, "You aren't selling anything yet");
  check('sign-up returns to the page that asked for it', page.url().endsWith('/activity'), page.url());

  await page.goto(`${URL_}/profile/edit`, { waitUntil: 'networkidle0' });
  await page.select('select[name="locality"]', 'Kothapet');
  await press(page, 'Save');
  await see(page, 'Saved');
  await page.reload({ waitUntil: 'networkidle0' });
  const locality = await page.$eval('select[name="locality"]', (s) => s.value);
  check('profile survives a reload', locality === 'Kothapet', locality);
  await page.screenshot({ path: `${OUT}profile.png` });
  const readable = await page.evaluate(() => document.cookie);
  check('scripts cannot read the session cookie', readable === '', readable);

  await page.goto(`${URL_}/profile`, { waitUntil: 'networkidle0' });
  await press(page, 'Sign Out');
  await press(page, 'Yes, sign out');
  await page.waitForFunction(() => location.pathname === '/login');
  await page.goto(`${URL_}/profile`, { waitUntil: 'networkidle0' });
  check('signed out means signed out', new URL(page.url()).pathname === '/login', page.url());
  await fill(page, 'Email Address', 'ravi@example.com');
  await page.type('input[name="password"]', 'correct horse');
  await press(page, 'Sign In');
  await see(page, 'ravi@example.com');
  check('signs back in', page.url().endsWith('/profile'), page.url());
}

async function fillRegister(page, name, email) {
  await fill(page, 'Full Name', name);
  await fill(page, 'Email Address', email);
  await page.$eval('input[value="female"]', (radio) => radio.click());
  await page.type('input[name="password"]', 'correct horse');
  await page.type('input[name="confirm"]', 'correct horse');
  await page.$eval('input[name="terms"]', (box) => box.click());
  await press(page, 'Register Now');
}

async function signUp(browser, name, expected) {
  const page = await openPage(browser, 390, { expected, member: false });
  await page.goto(`${URL_}/signup?next=/community`, { waitUntil: 'networkidle0' });
  await fillRegister(page, name, `${name.toLowerCase()}@example.com`);
  await see(page, 'Fresh Kolakaluru');
  return page;
}

/** Two people: one posts and lists a chair; the other likes, comments, saves it and asks for the number. */
async function checkPostsAndListings(browser) {
  const [seller, buyer] = await Promise.all([signUp(browser, 'Sita', 400), signUp(browser, 'Kiran')]);

  await seller.goto(`${URL_}/community/new`, { waitUntil: 'networkidle0' });
  await seller.type('textarea[name="text"]', 'Power cut in our lane, anyone else?');
  await press(seller, 'Post');
  await seller.waitForFunction(() => location.pathname.startsWith('/posts/'));
  await buyer.goto(seller.url(), { waitUntil: 'networkidle0' });
  await press(buyer, 'Like, 0 so far');
  await buyer.waitForSelector('button[aria-label="Like, 1 so far"]:not([disabled])');
  await buyer.type('main input[name="text"]', 'Yes, ours too');
  await press(buyer, 'Send');
  await see(buyer, 'Yes, ours too');
  await buyer.reload({ waitUntil: 'networkidle0' });
  await see(buyer, 'Yes, ours too');
  const liked = await buyer.$('button[aria-label="Like, 1 so far"][aria-pressed="true"]');
  check('a like and a comment survive a reload', Boolean(liked));
  await seller.goto(`${URL_}/`, { waitUntil: 'networkidle0' });
  await seller.waitForSelector('a[aria-label="Notifications, 2 new"]');
  await seller.$eval('a[aria-label^="Notifications"]', (a) => a.click());
  await see(seller, 'Kiran commented on your post');
  await seller.screenshot({ path: `${OUT}notifications.png`, fullPage: true });
  await seller.goto(`${URL_}/`, { waitUntil: 'networkidle0' });
  await seller.waitForSelector('a[aria-label="Notifications"]');
  check('the author hears about a like and a comment', true);

  await seller.goto(`${URL_}/listings/new?type=product`, { waitUntil: 'networkidle0' });
  /** The form ignores a press just after a step has changed, so a double tap cannot send it. */
  const next = async (name) => {
    await new Promise((done) => setTimeout(done, 600));
    await press(seller, name);
  };
  await next('Next: Item Details');
  await see(seller, 'Give it a title');
  check('the form points at what is missing', true);
  await seller.screenshot({ path: `${OUT}listing-form.png`, fullPage: true });
  await seller.type('input[name="title"]', 'Rosewood chair');
  await seller.type('input[name="price"]', '1200');
  await seller.select('select[name="category"]', 'furniture');
  await next('Next: Item Details');
  await seller.$eval('input[name="condition"][value="good"]', (radio) => radio.click());
  await next('Next: Location');
  await seller.select('select[name="locality"]', 'Morrispet');
  await next('Next: Photos');
  await seller.type('input[name="phone"]', '98765 43210');
  await next('Submit for review');
  await see(seller, 'Your item is submitted!');
  await seller.goto(seller.url().replace('/submissions/listing/', '/listings/'), {
    waitUntil: 'networkidle0',
  });
  await see(seller, 'This is your listing');

  await buyer.goto(`${URL_}/marketplace?q=rosewood`, { waitUntil: 'networkidle0' });
  await buyer.$eval(LISTING_LINK, (a) => a.click());
  await see(buyer, 'Rosewood chair');
  await press(buyer, 'Show phone number');
  await see(buyer, 'Call +919876543210');
  await press(buyer, 'Save');
  await buyer.waitForSelector('button[aria-pressed="true"]:not([disabled])');
  await buyer.goto(`${URL_}/activity?tab=saved`, { waitUntil: 'networkidle0' });
  await see(buyer, 'Rosewood chair');
  check('search, contact and save work', true);

  await press(seller, 'Mark as sold');
  await see(seller, 'Only you can see it');
  const visitor = await openPage(browser, 390, { expected: 404 });
  await visitor.goto(seller.url(), { waitUntil: 'networkidle0' });
  await see(visitor, 'This listing is no longer here');
  check('a sold listing disappears for everyone else', true);
  await press(seller, 'Delete');
  await press(seller, 'Yes, delete');
  await see(seller, "You aren't selling anything yet");
  check('the owner can take a listing down', true);
}

/** Fills a date box with a day some days from now, the way its own picker does. */
const setDate = (page, name, days) =>
  page.$eval(
    `input[name="${name}"]`,
    (box, value) => {
      box.value = value;
    },
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10),
  );

/** From "it is waiting" to the page of the item itself, which its owner and the admins can open. */
async function openSent(page) {
  await see(page, 'waiting for admin approval');
  const [, kind, id] = /submissions\/(\w+)\/(\w+)/.exec(page.url());
  const list = { place: 'places', event: 'events', promotion: 'offers' }[kind];
  await page.goto(`${URL_}/${list}/${id}`, { waitUntil: 'networkidle0' });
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

/** An owner adds a shop; an admin approves it; a visitor finds it. */
async function checkApproval(browser) {
  const [owner, admin] = await Promise.all([
    signUp(browser, 'Meena'),
    openPage(browser, 390, { member: false }),
  ]);
  /** Every step of a form is on the page from the start, so a field can be filled before its step shows. */
  const fillHidden = (name, value) =>
    owner.$eval(`input[name="${name}"]`, (box, v) => void (box.value = v), value);
  await owner.goto(`${URL_}/places/new?type=business`, { waitUntil: 'networkidle0' });
  await fillHidden('name', 'Meena Tailors');
  await fillHidden('category', 'Tailoring');
  await owner.select('select[name="locality"]', 'Kothapet');
  await fillHidden('address', 'Near the water tank');
  await sendForm(owner, 'Send for approval');
  await openSent(owner);
  await owner.screenshot({ path: `${OUT}place-waiting.png`, fullPage: true });

  const search = `${URL_}/businesses?q=tailors`;
  const visitor = await openPage(browser, 390);
  await visitor.goto(search, { waitUntil: 'networkidle0' });
  await see(visitor, 'Nothing matches these filters');
  check('a new business stays hidden until approved', true);

  await admin.goto(`${URL_}/login?next=/review`, { waitUntil: 'networkidle0' });
  await fill(admin, 'Email Address', SAMPLE_ADMIN.email);
  await admin.type('input[name="password"]', SAMPLE_ADMIN.password);
  await press(admin, 'Sign In');
  await see(admin, 'Meena Tailors');
  await admin.screenshot({ path: `${OUT}review.png`, fullPage: true });
  await admin.evaluate(() =>
    [...document.querySelectorAll('main a')].find((a) => a.textContent.includes('Meena Tailors')).click(),
  );
  await see(admin, 'Internal notes');
  await press(admin, 'Approve');
  await see(admin, 'Hide');
  await visitor.goto(search, { waitUntil: 'networkidle0' });
  await see(visitor, 'Meena Tailors');
  check('an approved business can be found', true);

  // With a live business, its owner can promote it.
  await owner.goto(`${URL_}/ads/new`, { waitUntil: 'networkidle0' });
  await owner.waitForSelector('select[name="target"]');
  await owner.select(
    'select[name="target"]',
    await owner.$eval('select[name="target"]', (s) => s.options[1].value),
  );
  await fillHidden('title', 'Blouse stitching from 250');
  await fillHidden('subtitle', 'This week at Meena Tailors');
  await setDate(owner, 'endsAt', 7);
  await owner.screenshot({ path: `${OUT}offer-form.png`, fullPage: true });
  await sendForm(owner, 'Send for approval');
  await openSent(owner);
  await owner.screenshot({ path: `${OUT}banner-waiting.png`, fullPage: true });
  await admin.goto(owner.url(), { waitUntil: 'networkidle0' });
  await press(admin, 'Approve');
  await see(admin, 'Admin: Live');
  await visitor.goto(`${URL_}/ads`, { waitUntil: 'networkidle0' });
  const banner = await visitor.$$eval('main a[href^="/offers/"]', (all) => {
    const found = all.find((a) => a.textContent.includes('Blouse stitching'));
    return found && { href: found.getAttribute('href'), text: found.closest('article').textContent };
  });
  check('an approved banner is listed', Boolean(banner), JSON.stringify(banner));
  check('the banner is labelled', banner?.text.includes('Sponsored'));

  await admin.goto(`${URL_}/reports`, { waitUntil: 'networkidle0' });
  await see(admin, 'weekend badminton');
  await admin.screenshot({ path: `${OUT}reports.png`, fullPage: true });
  await admin.evaluate(() => document.querySelector('main a[href^="/admin/reports/post/"]').click());
  await see(admin, 'The game was last week.');
  await press(admin, 'Hide it');
  await admin.type('textarea[name="reason"]', 'The game is over');
  await admin.click('dialog[open] button[type="submit"]');
  await see(admin, 'Resolved');
  await visitor.goto(`${URL_}/search?q=weekend%20badminton%20players`, { waitUntil: 'networkidle0' });
  await see(visitor, 'Nothing found');
  check('a reported post can be hidden', true);
  await visitor.goto(`${URL_}/search?q=tailors`, { waitUntil: 'networkidle0' });
  await see(visitor, 'Meena Tailors');
  await visitor.screenshot({ path: `${OUT}search.png`, fullPage: true });
  check('search finds what was just approved', true);
}

/** Resolves once the sample API is listening; rejects if it stops first. */
function startApi() {
  const api = spawn(process.execPath, ['dev/sampleServer.js'], {
    cwd: fileURLToPath(new URL('../server/', import.meta.url)),
    env: { ...process.env, PORT: String(API_PORT), APP_ORIGIN: URL_, TRUST_PROXY: '1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const ready = new Promise((resolve, reject) => {
    api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
    api.on('exit', (code) => reject(new Error(`the API stopped with code ${code}`)));
  });
  return { api, ready };
}

mkdirSync(OUT, { recursive: true });
process.env.API_URL = `http://localhost:${API_PORT}`;
const root = fileURLToPath(new URL('../client/', import.meta.url));
const { api, ready } = startApi();
let vite;
let browser;
try {
  vite = await createServer({
    root,
    configFile: `${root}vite.config.js`,
    server: { port: PORT },
    logLevel: 'error',
  });
  await Promise.all([ready, vite.listen()]);
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  await (await openPage(browser, 390)).goto(URL_, { waitUntil: 'networkidle0' }); // warms the dev server once
  if (!part || part === 'pages') {
    await Promise.all([checkWidths(browser, WIDTHS.slice(0, 5)), checkWidths(browser, WIDTHS.slice(5))]);
    await closeVisitors();
  }
  if (!part || part === 'phone') {
    await checkPhone(browser);
    await checkBehaviour(browser);
    await closeVisitors();
  }
  if (!part || part === 'flows') {
    await Promise.all([checkAccount(browser), checkPostsAndListings(browser), checkApproval(browser)]);
  }
} catch (err) {
  failures.push(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  await vite?.close();
  api.kill();
}
console.log(`${passed} checks passed, ${failures.length} failed`);
failures.forEach((f) => console.log(`FAIL ${f}`));
process.exit(failures.length ? 1 : 0);
