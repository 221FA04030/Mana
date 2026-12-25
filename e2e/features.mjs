/**
 * The pages behind Home's shortcuts, used the way people use them, on the demo content in a throwaway database
 * (server/dev/demoPreview.js, which needs the settings in server/.env). `node e2e/features.mjs`. Screenshots go
 * to e2e/output/features/. CHROME_PATH overrides the browser.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const PORT = 5287;
const API_PORT = 4287;
const SITE = `http://localhost:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = at('./output/features/');
const WIDTHS = [320, 390, 430, 820, 1440];
const SHOTS = { 390: 'phone', 1440: 'desktop' };

/** [name, address, h1, words to search, chip to press, panel filter [label, option], order [name, label], first link] */
const listing = 'main a[href^="/listings/"]:not([href*="new"])';
const place = 'main a[href^="/places/"]:not([href*="new"])';
const stall = 'main a[href^="/street-food/"]:not([href*="new"])';
const LOW = ['Price: low to high', 'priceOf'];
const FEATURES = [
  ['community', '/community', 'Community', null, 'Questions', null, null, 'main a[href^="/posts/"]'],
  ['buy-sell', '/marketplace', 'Buy & Sell', 'sofa', 'Furniture', ['Condition', 'Good'], LOW, listing],
  ['bikes', '/rentals?type=bike', 'Bike & Car Rentals', 'pulsar', null, ['Brand', 'TVS'], LOW, listing],
  ['cars', '/rentals?type=car', 'Bike & Car Rentals', 'innova', null, ['Seats', '5 or more'], LOW, listing],
  ['houses', '/houses', 'House Rentals', 'balcony', 'House', ['Bedrooms', '3 or more'], LOW, listing],
  [
    'street-food',
    '/street-food',
    'Discover Street Food',
    'dosa',
    null,
    ['Locality', 'Kothapet'],
    null,
    stall,
  ],
  ['restaurants', '/restaurants', 'Restaurants', 'biryani', 'Bakery', ['Locality', 'Bose Road'], null, place],
  ['hotels', '/hotels', 'Hotels', 'canal', 'Hotel', ['Must have', 'AC'], LOW, place],
  [
    'events',
    '/events',
    'Events',
    'kite',
    'Festivals',
    ['Entry', 'Free'],
    null,
    'main a[href^="/events/"]:not([href*="new"])',
  ],
  ['offers', '/offers', 'Offers', 'dinners', null, null, null, 'main a[href^="/offers/"]:not([href*="new"])'],
  ['ads', '/ads', 'Advertisements', null, null, null, null, 'main a[href^="/offers/"]:not([href*="new"])'],
];

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
}

const api = spawn(process.execPath, [`--env-file=${process.env.ENV_FILE ?? '.env'}`, 'dev/demoPreview.js'], {
  cwd: at('../server/'),
  env: { ...process.env, PORT: String(API_PORT), APP_ORIGIN: SITE, TRUST_PROXY: '1' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const ready = new Promise((resolve, reject) => {
  api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
  api.on('exit', (code) => reject(new Error(`the API stopped with code ${code}`)));
});

let cookie;
let visitors = 0;
async function openPage(browser, { isQuiet } = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  waiting.set(page, new Map());
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) waiting.get(page).clear();
    waiting.get(page).set(r, Date.now());
  });
  for (const over of ['requestfinished', 'requestfailed']) page.on(over, (r) => waiting.get(page).delete(r));
  visitors += 1;
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.0.2.${visitors}` });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setViewport({ width: 390, height: 844 });
  const where = () => page.url().replace(SITE, '');
  if (!isQuiet) {
    page.on(
      'console',
      (m) => m.type() === 'error' && failures.push(`console error on ${where()}: ${m.text()}`),
    );
    page.on('requestfailed', (r) => {
      if (r.failure()?.errorText !== 'net::ERR_ABORTED')
        failures.push(`request failed on ${where()}: ${r.url()}`);
    });
  }
  page.on('pageerror', (e) => failures.push(`page error on ${where()}: ${e.message}`));
  const [name, value] = cookie.split('=');
  await page.setCookie({ name, value, url: SITE });
  return page;
}

const waiting = new WeakMap(); // each page's requests still on their way, and since when
/** Vite's development server can leave a page's script, fetched ahead of need, without an end. The API may not. */
const isAwaited = ([request, since]) => request.resourceType() !== 'script' || Date.now() - since < 5000;
/** Until nothing has been on its way for a moment. Puppeteer's own wait counts requests a page change has dropped. */
async function settled(page) {
  const until = Date.now() + 20_000;
  for (let quiet = 0; quiet < 5;) {
    const left = [...waiting.get(page)].filter(isAwaited);
    if (Date.now() > until) throw new Error(`${page.url()} still waits for ${left.map(([r]) => r.url())}`);
    quiet = left.length ? 0 : quiet + 1;
    await new Promise((done) => setTimeout(done, 50));
  }
}
async function go(page, path) {
  await page.goto(SITE + path, { waitUntil: 'load' });
  await page.waitForSelector('h1');
  await settled(page);
}
const heading = (page) => page.$eval('main h1', (h) => h.textContent.trim());
const text = (page) => page.$eval('main', (m) => m.innerText);

/** Every photo loaded, whether or not it has been scrolled to. */
async function loadPhotos(page) {
  await page.$$eval('main img', (all) => all.forEach((img) => (img.loading = 'eager')));
  await settled(page);
  return page.$$eval('main img', (all) =>
    all.filter((img) => img.offsetWidth && !(img.complete && img.naturalWidth)).map((img) => img.src),
  );
}

async function lookAt(page, name) {
  const broken = await loadPhotos(page);
  check(`${name}: every photo loads`, !broken.length, broken.join(' '));
  for (const width of WIDTHS) {
    await page.setViewport({ width, height: width < 800 ? 844 : 1000 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(`${name}: no sideways scroll at ${width}`, wide <= 0, `by ${wide}`);
    if (SHOTS[width]) {
      await loadPhotos(page);
      await page.screenshot({ path: `${OUT}${name}-${SHOTS[width]}.png`, fullPage: true });
    }
  }
  await page.setViewport({ width: 390, height: 844 });
}

const press = async (page, name) => {
  await page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
  await settled(page);
};
const isPressed = (page, name) =>
  page.$$eval(
    'main button[aria-pressed=true]',
    (all, wanted) => all.some((b) => b.textContent.trim() === wanted),
    name,
  );
/** The amounts on the cards of the main list, in order. */
const prices = (page) =>
  page.$$eval('main ul:last-of-type article', (all) =>
    all.flatMap((card) => {
      const found = /₹([\d,]+)/.exec(card.innerText);
      return found ? [Number(found[1].replaceAll(',', ''))] : [];
    }),
  );

async function checkFeature(browser, [name, path, h1, words, chip, filter, order, link]) {
  const page = await openPage(browser);
  await go(page, '/');
  await go(page, path);
  check(`${name}: heading`, (await heading(page)).startsWith(h1), await heading(page));
  check(`${name}: has items`, Boolean(await page.$(link)));
  await lookAt(page, name);

  if (words) {
    await page.locator('main form[role=search] input').fill(words);
    await page.keyboard.press('Enter');
    await settled(page);
    const url = new URL(page.url());
    check(`${name}: search is in the address`, url.searchParams.get('q') === words, page.url());
    check(`${name}: search finds something`, Boolean(await page.$(link)));
  }
  if (chip) {
    await go(page, path);
    await press(page, chip);
    check(`${name}: chip ${chip} is on`, await isPressed(page, chip));
    check(`${name}: chip ${chip} finds something`, Boolean(await page.$(link)));
  }
  const narrowed = page.url();
  // A card opens its page; Back returns to the same filtered list.
  await page.$eval(link, (a) => a.click());
  await page.waitForFunction(
    () => !document.querySelector('main [aria-busy=true]') && document.querySelector('main h1'),
  );
  await settled(page);
  check(`${name}: a card opens its page`, page.url() !== narrowed, page.url());
  const detail = page.url();
  await lookAt(page, `${name}-detail`);
  await press(page, 'Back');
  await settled(page);
  check(`${name}: Back keeps the filters`, page.url() === narrowed, `${page.url()} not ${narrowed}`);

  if (filter) {
    await go(page, path);
    await press(page, 'Filters');
    await page.locator(`::-p-aria([name="${filter[0]}"][role="combobox"])`).wait();
    const box = await page.$(`::-p-aria([name="${filter[0]}"][role="combobox"])`);
    const value = await box.evaluate(
      (select, label) => [...select.options].find((o) => o.text === label)?.value,
      filter[1],
    );
    await box.select(value);
    await press(page, 'Show results');
    check(`${name}: ${filter[0]} is in the address`, page.url().includes('='), page.url());
    check(`${name}: ${filter[0]} finds something`, Boolean(await page.$(link)));
    await press(page, `Remove ${filter[1]}`);
    check(`${name}: the filter comes off`, !(await page.$('[aria-label="Chosen filters"]')));
  }
  if (order) {
    await go(page, path);
    const box = await page.$('main ::-p-aria([name="Order"][role="combobox"])');
    await box.select('price_low');
    await settled(page);
    const found = await prices(page);
    check(
      `${name}: cheapest first`,
      found.length > 1 && found.every((n, i) => !i || n >= found[i - 1]),
      found.join(' '),
    );
  }
  // Opened directly, Back leads to the list it belongs to.
  const direct = await openPage(browser);
  await go(direct, detail.replace(SITE, ''));
  await press(direct, 'Back');
  await settled(direct);
  check(`${name}: Back from a shared link`, !direct.url().includes(detail), direct.url());
  await direct.close();

  // Nothing found, still loading, and a server that fails.
  await go(page, `${path}${path.includes('?') ? '&' : '?'}q=zzzz`);
  check(`${name}: says when nothing matches`, /match|No vehicles found/.test(await text(page)));
  await page.close();
  const slow = await openPage(browser, { isQuiet: true });
  await slow.setRequestInterception(true);
  let mode = 'wait';
  const held = [];
  slow.on('request', (r) => {
    const isList = /\/api\/v1\/(listings|places|street-food|posts|events|promotions)\?/.test(r.url());
    if (!isList) return r.continue();
    if (mode === 'wait') return held.push(r);
    return r.respond({ status: 500, contentType: 'application/json', body: '{"error":{"message":"No"}}' });
  });
  await slow.goto(SITE + path, { waitUntil: 'domcontentloaded' });
  await slow.waitForSelector('main h1');
  await slow
    .waitForSelector('main [role=status][aria-label=Loading]', { timeout: 5000 })
    .then(() => check(`${name}: shows it is loading`, true))
    .catch(() => check(`${name}: shows it is loading`, false));
  mode = 'fail';
  for (const r of held)
    await r.respond({ status: 500, contentType: 'application/json', body: '{"error":{"message":"No"}}' });
  await slow
    .waitForFunction(() => /didn't load/.test(document.querySelector('main').innerText), { timeout: 15_000 })
    .then(() => check(`${name}: says when it did not load`, true))
    .catch(() => check(`${name}: says when it did not load`, false));
  await slow.close();
}

async function checkShortcuts(browser) {
  const page = await openPage(browser);
  await go(page, '/');
  const links = await page.$$eval('main nav a, main a', (all) => [
    ...new Set(all.map((a) => a.getAttribute('href'))),
  ]);
  for (const path of ['/community', '/marketplace', '/rentals', '/houses', '/restaurants', '/events'])
    check(`Home leads to ${path}`, links.includes(path));
  const bar = await page.$$eval('nav[aria-label="Main"]', (all) =>
    all
      .filter((n) => n.offsetHeight)
      .flatMap((n) => [...n.querySelectorAll('a')].map((a) => a.getAttribute('href'))),
  );
  for (const path of bar) {
    await go(page, '/marketplace');
    await page.evaluate((to) => {
      const nav = [...document.querySelectorAll('nav[aria-label="Main"]')].find((n) => n.offsetHeight);
      nav.querySelector(`a[href="${to}"]`).click();
    }, path);
    await settled(page);
    check(`the bottom bar opens ${path}`, page.url() === SITE + path, page.url());
  }
  for (const [name, path] of [
    ['more-explore', '/explore'],
    ['promotions', '/promotions'],
    ['form-car', '/listings/new?type=car'],
    ['form-hotel', '/places/new?type=hotel'],
    ['form-post', '/community/new'],
  ]) {
    await go(page, path);
    await lookAt(page, name);
  }
  await page.close();
}

mkdirSync(OUT, { recursive: true });
process.env.API_URL = `http://localhost:${API_PORT}`;
let vite;
let browser;
try {
  const root = at('../client/');
  vite = await createServer({
    root,
    configFile: `${root}vite.config.js`,
    server: { port: PORT },
    logLevel: 'error',
  });
  await Promise.all([ready, vite.listen()]);
  const signIn = await fetch(`${SITE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: SITE },
    body: JSON.stringify({ email: 'user@sample.invalid', password: 'preview only' }),
  });
  if (!signIn.ok) throw new Error(`could not sign in: ${signIn.status}`);
  cookie = signIn.headers.getSetCookie()[0].split(';')[0];
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const wanted = process.argv[2];
  const jobs = [
    ...FEATURES.filter(([name]) => !wanted || name === wanted).map((f) => [
      f[0],
      () => checkFeature(browser, f),
    ]),
    ...(!wanted || wanted === 'shortcuts' ? [['shortcuts', () => checkShortcuts(browser)]] : []),
  ];
  async function worker() {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [name, run] = job;
      await run().catch((err) => failures.push(`${name} stopped early: ${err.message.split('\n')[0]}`));
      console.log(`done ${name}`);
    }
  }
  await Promise.all([1, 2, 3].map(worker));
} catch (err) {
  failures.push(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  await vite?.close();
  api.kill();
}
console.log(`${passed} checks passed`);
for (const failure of new Set(failures)) console.log(`FAIL ${failure}`);
process.exit(failures.length ? 1 : 0);
