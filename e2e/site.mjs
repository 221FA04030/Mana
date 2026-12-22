/**
 * Checks the built site as production serves it: one server for pages and API, with its security rules.
 * Needs `npm run build` first. Uses the throwaway sample database.
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const PORT = 4191;
const SITE = `http://localhost:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const at = (path) => fileURLToPath(new URL(path, import.meta.url));

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
}

const api = spawn(process.execPath, ['dev/sampleServer.js'], {
  cwd: at('../server/'),
  env: { ...process.env, PORT: String(PORT), APP_ORIGIN: SITE, SITE_DIR: at('../client/dist') },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const ready = new Promise((resolve, reject) => {
  api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
  api.on('exit', (code) => reject(new Error(`the server stopped with code ${code}`)));
});

let browser;
try {
  await ready;
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  page.on('console', (m) => m.type() === 'error' && failures.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));

  // Everything but signing in is for members: join once, and use that session in the browser too.
  const joined = await fetch(`${SITE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: SITE },
    body: JSON.stringify({ name: 'Site Check', email: 'site@example.com', password: 'correct horse' }),
  });
  check('a visitor can join', joined.status === 201, String(joined.status));
  const [cookie] = joined.headers.getSetCookie()[0].split(';');
  const home = await fetch(`${SITE}/api/v1/home`, { headers: { cookie } });
  check('the API wants a session', (await fetch(`${SITE}/api/v1/home`)).status === 401);
  const { events, businesses } = (await home.json()).data;
  const [name, value] = cookie.split('=');
  await page.setCookie({ name, value, url: SITE });
  for (const path of [
    '/',
    '/marketplace',
    `/events/${events[0].id}`,
    `/places/${businesses[0].id}`,
    '/login',
  ]) {
    const response = await page.goto(SITE + path, { waitUntil: 'networkidle0' });
    const served = /<title>(.*?)<\/title>/.exec(await response.text())[1].replaceAll('&amp;', '&');
    check(`${path} opens`, response.status() === 200 && (await page.$('main h1, main section')) !== null);
    // Pages are for members, so what the server sends before sign-in names nothing in particular.
    check(`${path} serves the general title`, served === 'Mana Tenali: everything local in Tenali', served);
  }

  await page.deleteCookie({ name, url: SITE });
  await page.goto(`${SITE}/signup`, { waitUntil: 'networkidle0' });
  await page.type('input[name="name"]', 'Ravi Teja');
  await page.type('input[name="email"]', 'ravi@example.com');
  await page.type('input[name="phone"]', '9876543210');
  await page.$eval('input[value="male"]', (radio) => radio.click());
  await page.type('input[name="password"]', 'correct horse');
  await page.type('input[name="confirm"]', 'correct horse');
  await page.$eval('input[name="terms"]', (box) => box.click());
  await page.click('main form button[type="submit"]');
  await page.waitForFunction(() => location.pathname !== '/signup', { timeout: 8000 });
  await page.goto(`${SITE}/profile`, { waitUntil: 'networkidle0' });
  check('signing up works on the built site', (await page.content()).includes('ravi@example.com'));

  for (const file of ['/share.png', '/icon-192.png', '/icon-512.png', '/site.webmanifest', '/favicon.svg']) {
    check(`${file} is there`, (await fetch(SITE + file)).ok);
  }
  const packed = await fetch(`${SITE}/`, { headers: { 'Accept-Encoding': 'gzip' } });
  check('answers are compressed', packed.headers.get('content-encoding') === 'gzip');
} catch (err) {
  failures.push(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  api.kill();
}
console.log(`${passed} checks passed, ${failures.length} failed`);
failures.forEach((f) => console.log(`FAIL ${f}`));
process.exit(failures.length ? 1 : 0);
