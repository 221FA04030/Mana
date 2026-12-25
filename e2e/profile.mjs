/**
 * Profile on a phone: every control on it, on the built site with the real API and its throwaway sample database.
 * `npm run build` first, then `node e2e/profile.mjs`. Photo uploads are answered here, so nothing reaches
 * Cloudinary. Screenshots go to e2e/output/profile/, to hold beside Docs/profile_page_Refrence.png.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const PORT = 4197;
const SITE = `http://localhost:${PORT}`;
const OUT = at('./output/profile/');
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PHOTO = at('../client/src/assets/photos/kuchipudi-480.webp');
const PERSON = { name: 'Ravi Teja', email: 'ravi@example.com', password: 'correct horse' };

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(name);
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

/** Answers for Cloudinary. */
function answer(request) {
  const { hostname } = new URL(request.url());
  if (hostname === 'api.cloudinary.com')
    return request.respond({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
      body: '{}',
    });
  if (hostname !== 'res.cloudinary.com') return request.continue();
  return request.respond({ status: 200, contentType: 'image/webp', body: readFileSync(PHOTO) });
}

/** One signed-in session: `cookie` to put in a browser and `send` to use the API directly. */
async function session(path, body) {
  const request = (method, to, content, cookie) =>
    fetch(`${SITE}/api/v1${to}`, {
      method,
      headers: { 'Content-Type': 'application/json', Origin: SITE, ...(cookie && { cookie }) },
      body: content && JSON.stringify(content),
    });
  const response = await request('POST', path, body);
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`);
  const [cookie] = response.headers.getSetCookie()[0].split(';');
  return { cookie, send: (method, to, content) => request(method, to, content, cookie) };
}

let browser;
try {
  mkdirSync(OUT, { recursive: true });
  await ready;
  const me = await session('/auth/register', PERSON);
  const other = await session('/auth/login', { email: PERSON.email, password: PERSON.password });
  const { data: home } = await (await me.send('GET', '/home')).json();
  const [post] = home.community;
  await me.send('POST', '/posts', { text: 'Good morning, Tenali' });
  await me.send('PUT', `/posts/${post.id}/like`);
  await me.send('POST', `/posts/${post.id}/comments`, { text: 'Lovely' });
  await me.send('POST', `/posts/${post.id}/comments`, { text: 'See you there' });
  await me.send('PUT', `/saved/place/${home.businesses[0].id}`);
  await me.send('PUT', `/saved/event/${home.events[0].id}`);

  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => check('no page errors', false, e.message));
  await page.setRequestInterception(true);
  page.on('request', answer);
  await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const [name, value] = me.cookie.split('=');
  await page.setCookie({ name, value, url: SITE });
  const open = (path) => page.goto(SITE + path, { waitUntil: 'networkidle0' });
  const text = () => page.$eval('main', (main) => main.innerText);
  /** Into the middle of the screen first, clear of the floating bar, as a person would scroll it. */
  const tap = async (element) => {
    await element.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await element.tap();
  };
  const press = async (label) =>
    tap(await page.waitForSelector(`::-p-aria([name="${label}"][role="button"])`, { timeout: 8000 }));
  const arrive = (path) =>
    page.waitForFunction((to) => location.pathname + location.search === to, { timeout: 8000 }, path);
  /** Waits for words on the page or in the open question. */
  const see = (words) =>
    page.waitForFunction(
      (w) => [...document.querySelectorAll('main, dialog[open]')].some((el) => el.innerText.includes(w)),
      { timeout: 8000 },
      words,
    );

  await open('/profile');
  const words = await text();
  check('shows who is signed in', words.includes(PERSON.name) && words.includes(PERSON.email), words);
  const counts = await page.$$eval('main dl > div', (all) =>
    Object.fromEntries(
      all.map((one) => [one.querySelector('dt').innerText, one.querySelector('dd').innerText.trim()]),
    ),
  );
  check(
    'the four numbers are real',
    JSON.stringify(counts) === JSON.stringify({ Posts: '1', Likes: '1', Saved: '2', Comments: '2' }),
    JSON.stringify(counts),
  );

  const chooser = page.waitForFileChooser();
  await press('Change photo');
  await (await chooser).accept([PHOTO]);
  await page.waitForSelector('main section img[src*="res.cloudinary.com"]', { timeout: 8000 });
  check('a new photo shows at once', true);
  await page.evaluate(() => document.activeElement.blur());
  await page.screenshot({ path: `${OUT}profile-412-screen.png` });

  for (const [label, path] of [
    ['Edit Profile', '/profile/edit'],
    ['My Listings', '/activity?tab=listings'],
    ['Saved Items', '/activity?tab=saved'],
    ['My Posts', '/activity?tab=posts'],
    ['Notifications', '/notifications'],
    ['Activity History', '/activity'],
    ['Personal Information', '/profile/edit'],
    ['Account & Security', '/profile/security'],
    ['Notifications & Permissions', '/profile/permissions'],
  ]) {
    await open('/profile');
    const link = await page.evaluateHandle(
      (wanted) =>
        [...document.querySelectorAll('main a')].find((a) => a.innerText.trim().split('\n')[0] === wanted),
      label,
    );
    await tap(link.asElement());
    const went = await arrive(path).then(
      () => true,
      () => false,
    );
    check(`${label} opens ${path}`, went && (await page.$('main h1')) !== null, page.url());
  }

  await open('/profile');
  const dead = await page.$$eval('main li', (all) =>
    all
      .filter((li) => li.innerText.includes('Not yet'))
      .map((li) => [li.innerText.split('\n').join(' '), li.querySelector('a, button')]),
  );
  check(
    'what does not exist says so and is not a link',
    dead.length === 2 && dead.every(([, control]) => control === null),
    JSON.stringify(dead),
  );

  for (const width of [320, 360, 375, 390, 412, 430, 768, 1024, 1440]) {
    await page.setViewport({ width, height: 844, deviceScaleFactor: 2 });
    const { over, clipped } = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      clipped: [...document.querySelectorAll('main *')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible')
        .filter((el) => !el.querySelector('img') && !el.matches('.sr-only'))
        .map((el) => el.innerText.slice(0, 30)),
    }));
    check(`fits at ${width}`, over <= 0 && !clipped.length, `${over}px ${clipped}`);
    await page.screenshot({ path: `${OUT}profile-${width}.png`, fullPage: true });
  }
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await open('/profile'); // changing to a phone reloads the page
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await new Promise((r) => setTimeout(r, 300));
  const gap = await page.evaluate(() => {
    const bar = document.querySelector('nav[aria-label="Main"].fixed > div').getBoundingClientRect();
    const last = [...document.querySelectorAll('main button')].at(-1).getBoundingClientRect();
    return bar.top - last.bottom;
  });
  check('the bar never covers the last button', gap > 0, `${gap}px`);
  const active = await page.$eval('nav.fixed [aria-current="page"]', (a) => a.innerText.trim());
  check('Profile is the chosen tab', active === 'Profile', active);

  await open('/profile/edit');
  await page.locator('input[name="name"]').fill('Ravi Teja Kumar Venkata Subrahmanya Sastry');
  await page.select('select[name="locality"]', 'Kothapet');
  await press('Save');
  await see('Saved');
  await page.screenshot({ path: `${OUT}edit.png`, fullPage: true });
  await open('/profile');
  check('a changed name and locality show', /Sastry[\s\S]*Kothapet, Tenali/.test(await text()), await text());
  await page.screenshot({ path: `${OUT}long-name.png` });

  await open('/profile/permissions');
  check('says how the microphone stands', /Asks first|Allowed|Blocked|Not known/.test(await text()));
  await page.screenshot({ path: `${OUT}permissions.png`, fullPage: true });

  await open('/profile/security');
  await see('This device');
  await page.screenshot({ path: `${OUT}security.png`, fullPage: true });
  await page.type('input[name="password"]', 'wrong horse');
  await page.type('input[name="newPassword"]', 'battery staple');
  await press('Change password');
  await see('That is not your password.');
  check(
    'a wrong password changes nothing',
    (await other.send('GET', '/notifications/unread')).status === 200,
  );
  await page.locator('input[name="password"]').fill(PERSON.password);
  await press('Change password');
  await see('Changed');
  check(
    'changing it signs the other device out',
    (await other.send('GET', '/notifications/unread')).status === 401,
  );

  const third = await session('/auth/login', { email: PERSON.email, password: 'battery staple' });
  await open('/profile');
  await press('Sign Out on All Devices');
  await see('Sign out on all devices?');
  await page.screenshot({ path: `${OUT}sign-out.png` });
  await press('Cancel');
  check('Cancel signs nobody out', (await third.send('GET', '/notifications/unread')).status === 200);
  await press('Sign Out on All Devices');
  await press('Yes, sign out everywhere');
  await arrive('/login');
  check('all devices are signed out', (await third.send('GET', '/notifications/unread')).status === 401);

  const last = await session('/auth/login', { email: PERSON.email, password: 'battery staple' });
  const kept = await session('/auth/login', { email: PERSON.email, password: 'battery staple' });
  const [n, v] = last.cookie.split('=');
  await page.setCookie({ name: n, value: v, url: SITE });
  await open('/profile');
  await press('Sign Out');
  await press('Yes, sign out');
  await arrive('/login');
  check('Sign Out ends this session', (await last.send('GET', '/notifications/unread')).status === 401);
  check('and leaves other devices alone', (await kept.send('GET', '/notifications/unread')).status === 200);
} catch (err) {
  check('ran to the end', false, err.stack);
} finally {
  await browser?.close();
  api.kill();
}
console.log(`${passed} checks passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
