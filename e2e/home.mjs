/**
 * Browser checks for Home against the dev-only sample data. Starts and stops its own dev server.
 * CHROME_PATH overrides the browser. Screenshots go to e2e/output/.
 */
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const PORT = 5190;
const URL_ = `http://localhost:${PORT}`;
const OUT = fileURLToPath(new URL('./output/', import.meta.url));
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const WIDTHS = [320, 390, 768, 1024, 1440];
const PATHS = ['/', '/community', '/explore', '/search?q=rent', '/activity', '/profile', '/nope'];

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
}

async function openPage(browser, width, { reduced = false } = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height: 844 });
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  page.on('console', (m) => m.type() === 'error' && failures.push(`console error at ${width}: ${m.text()}`));
  page.on('pageerror', (e) => failures.push(`page error at ${width}: ${e.message}`));
  page.on('requestfailed', (request) => {
    // React's development double-mount cancels its first request; the second one is the real one.
    const reason = request.failure()?.errorText;
    if (reason !== 'net::ERR_ABORTED')
      failures.push(`request failed at ${width}: ${request.url()} ${reason}`);
  });
  return page;
}

async function checkWidth(browser, width) {
  const page = await openPage(browser, width);
  for (const path of PATHS) {
    await page.goto(URL_ + path, { waitUntil: 'networkidle0' });
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    check(`no sideways scroll ${path} @${width}`, scroll <= client, `${scroll} > ${client}`);
  }
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  const navs = await page.$$eval(
    'nav[aria-label="Main"]',
    (all) => all.filter((n) => n.offsetParent || n.offsetHeight).length,
  );
  check(`one main navigation @${width}`, navs === 1, String(navs));
  await page.screenshot({ path: `${OUT}home-${width}.png`, fullPage: true });
}

async function checkBehaviour(browser) {
  const page = await openPage(browser, 390, { reduced: true });
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  const shortcuts = await page.$$eval('nav[aria-label="Categories"] a', (all) =>
    all.map((a) => a.getAttribute('href')),
  );
  check('12 shortcuts', shortcuts.length === 12, String(shortcuts.length));
  for (const href of shortcuts.filter((h) => h.startsWith('/#'))) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.$eval(`nav[aria-label="Categories"] a[href="${href}"]`, (a) => a.click());
    await new Promise((r) => setTimeout(r, 120));
    const ok = await page.evaluate((id) => {
      const box = document.getElementById(id).getBoundingClientRect();
      const header = document.querySelector('header').getBoundingClientRect().bottom;
      return box.top >= header - 1 && box.top < window.innerHeight && box.left < window.innerWidth;
    }, href.slice(2));
    check(`shortcut ${href} lands in view`, ok);
  }
  const still = await page.$eval('.promo-track', (t) => getComputedStyle(t).animationName);
  check('no banner motion when reduced motion is asked for', still === 'none', still);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('header button');
  await page.waitForSelector('dialog[open]');
  await page.screenshot({ path: `${OUT}locality.png` });
  await page.evaluate(() =>
    [...document.querySelectorAll('dialog button')].find((b) => b.textContent === 'Kothapet').click(),
  );
  await page.waitForFunction(
    () => document.querySelector('#sec-marketplace h3').textContent === 'Activa 6G (2023)',
    { timeout: 5000 },
  );
  check('locality reorders listings', true);
}

async function checkBanner(browser) {
  const page = await openPage(browser, 390);
  await page.goto(URL_, { waitUntil: 'networkidle0' });
  const x = () => page.$eval('.promo-track', (t) => t.getBoundingClientRect().left);
  const from = await x();
  await new Promise((r) => setTimeout(r, 500));
  check('banner moves', (await x()) < from);
  await page.hover('.promo-viewport');
  await new Promise((r) => setTimeout(r, 100)); // the pause applies on the next frame
  const held = await x();
  await new Promise((r) => setTimeout(r, 400));
  check('banner pauses under the pointer', Math.abs((await x()) - held) < 0.5);
  // Last: once a script has played an animation, CSS can no longer pause it.
  const seam = await page.$eval('.promo-track', (t) => {
    const animation = t.getAnimations()[0];
    animation.pause();
    const at = (ms, card) => {
      animation.currentTime = ms;
      return card.getBoundingClientRect().left;
    };
    const [first, copy] = t.children;
    const jump = Math.abs(at(0, first) - at(31_999.99, copy));
    animation.currentTime = 0;
    animation.play();
    return jump;
  });
  check('banner loop has no jump', seam < 0.5, `${seam}px`);
}

mkdirSync(OUT, { recursive: true });
const root = fileURLToPath(new URL('../client/', import.meta.url));
const server = await createServer({
  root,
  mode: 'sample',
  configFile: `${root}vite.config.js`,
  server: { port: PORT },
  logLevel: 'error',
});
let browser;
try {
  await server.listen();
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  await (await openPage(browser, 390)).goto(URL_, { waitUntil: 'networkidle0' }); // warms the dev server once
  await Promise.all([...WIDTHS.map((w) => checkWidth(browser, w)), checkBanner(browser)]);
  await checkBehaviour(browser);
} catch (err) {
  failures.push(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  await server.close();
}
console.log(`${passed} checks passed, ${failures.length} failed`);
failures.forEach((f) => console.log(`FAIL ${f}`));
process.exit(failures.length ? 1 : 0);
