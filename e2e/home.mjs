/**
 * Browser checks against the real API on its throwaway sample database (server/dev/sampleServer.js).
 * Starts and stops its own servers. CHROME_PATH overrides the browser. Screenshots go to e2e/output/.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const PORT = 5190;
const API_PORT = 4190;
const URL_ = `http://localhost:${PORT}`;
const OUT = fileURLToPath(new URL('./output/', import.meta.url));
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const WIDTHS = [320, 390, 768, 1024, 1440];
const PATHS = [
  '/',
  '/community',
  '/explore',
  '/search?q=rent',
  '/activity',
  '/profile',
  '/login',
  '/signup',
  '/nope',
];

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

/** Type into a field found by its label. */
const fill = async (page, label, value) =>
  page.locator(`::-p-aria([name="${label}"][role="textbox"])`).fill(value);
const press = (page, name) => page.locator(`::-p-aria([name="${name}"][role="button"])`).click();
const see = (page, text) =>
  page.waitForFunction((t) => document.querySelector('main').innerText.includes(t), { timeout: 8000 }, text);

/** A new person: sign up, change details, reload, sign out, sign back in. */
async function checkAccount(browser) {
  const page = await openPage(browser, 390);
  await page.goto(`${URL_}/activity`, { waitUntil: 'networkidle0' });
  await page.$eval('main a[href^="/signup"]', (a) => a.click());
  await page.waitForSelector('input[name="name"]');
  await page.screenshot({ path: `${OUT}signup.png` });
  await fill(page, 'Your name', 'Ravi Teja');
  await fill(page, 'Email', 'ravi@example.com');
  await page.type('input[name="password"]', 'correct horse');
  await press(page, 'Create account');
  await see(page, 'Nothing here yet');
  check('sign-up returns to the page that asked for it', page.url().endsWith('/activity'), page.url());

  await page.goto(`${URL_}/profile`, { waitUntil: 'networkidle0' });
  await page.select('select[name="locality"]', 'Kothapet');
  await press(page, 'Save');
  await see(page, 'Saved');
  await page.reload({ waitUntil: 'networkidle0' });
  const locality = await page.$eval('select[name="locality"]', (s) => s.value);
  check('profile survives a reload', locality === 'Kothapet', locality);
  await page.screenshot({ path: `${OUT}profile.png` });
  const readable = await page.evaluate(() => document.cookie);
  check('scripts cannot read the session cookie', readable === '', readable);

  await press(page, 'Sign out');
  await see(page, "You're not signed in");
  await page.goto(`${URL_}/login`, { waitUntil: 'networkidle0' });
  await fill(page, 'Email', 'ravi@example.com');
  await page.type('input[name="password"]', 'correct horse');
  await press(page, 'Sign in');
  await see(page, 'ravi@example.com');
  check('signs back in', page.url().endsWith('/profile'), page.url());
}

/** Resolves once the sample API is listening; rejects if it stops first. */
function startApi() {
  const api = spawn(process.execPath, ['dev/sampleServer.js'], {
    cwd: fileURLToPath(new URL('../server/', import.meta.url)),
    env: { ...process.env, PORT: String(API_PORT), APP_ORIGIN: URL_ },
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
  await Promise.all([
    ...WIDTHS.map((w) => checkWidth(browser, w)),
    checkBanner(browser),
    checkAccount(browser),
  ]);
  await checkBehaviour(browser);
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
