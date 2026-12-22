/**
 * The admin dashboard in a real browser, on the real API and its throwaway sample database: who gets in, what
 * a role changes, and the main tasks. `node e2e/admin.mjs`. Screenshots go to e2e/output/admin/.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { SAMPLE_SUPER_ADMIN } from '../server/dev/sampleData.js';

const PORT = 5197;
const API_PORT = 4198;
const SITE = `http://localhost:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = at('./output/admin/');
const USER = { email: 'user@sample.invalid', password: 'sample-user' };

const failures = [];
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.push(`${name} ${detail}`);
}

const api = spawn(process.execPath, ['dev/sampleServer.js'], {
  cwd: at('../server/'),
  env: { ...process.env, PORT: String(API_PORT), APP_ORIGIN: SITE },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const ready = new Promise((resolve, reject) => {
  api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
  api.on('exit', (code) => reject(new Error(`the API stopped with code ${code}`)));
});

let browser;
const see = (page, text) =>
  page.waitForFunction((words) => document.body.innerText.includes(words), { timeout: 15_000 }, text);
/** Presses the button or link with exactly this text; in the open dialog when there is one. */
async function press(page, text) {
  const target = await page.waitForFunction(
    (words) => {
      const root = document.querySelector('dialog[open]') ?? document;
      return [...root.querySelectorAll('button, a')].find(
        (el) => el.offsetHeight && !el.disabled && el.innerText.trim() === words,
      );
    },
    { timeout: 15_000 },
    text,
  );
  await target.click();
}
const go = (page, path) => page.goto(SITE + path, { waitUntil: 'networkidle0' });
async function signIn(person, width) {
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width, height: 844 });
  page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
  await go(page, '/login');
  await press(page, 'Use my email instead');
  await page.type('input[name="email"]', person.email);
  await page.type('input[name="password"]', person.password);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => location.pathname === '/', { timeout: 15_000 });
  return page;
}
/** What the API itself answers this browser, whatever the pages show. */
const ask = (page, method, path, body) =>
  page.evaluate(
    async (m, p, b) =>
      (
        await fetch(`/api/v1${p}`, {
          method: m,
          headers: { 'Content-Type': 'application/json' },
          body: b && JSON.stringify(b),
        })
      ).status,
    method,
    path,
    body,
  );

mkdirSync(OUT, { recursive: true });
process.env.API_URL = `http://localhost:${API_PORT}`;
let vite;
try {
  const root = at('../client/');
  vite = await createServer({
    root,
    configFile: `${root}vite.config.js`,
    server: { port: PORT },
    logLevel: 'error',
  });
  await Promise.all([ready, vite.listen()]);
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const [boss, member] = await Promise.all([signIn(SAMPLE_SUPER_ADMIN, 1366), signIn(USER, 390)]);
  const me = await member.evaluate(async () => (await (await fetch('/api/v1/auth/me')).json()).data);

  // An ordinary member: the address, and the API directly.
  await go(member, '/admin/users');
  await see(member, 'This page is for administrators');
  check('a member is kept out of /admin', true);
  for (const [method, path, body] of [
    ['GET', '/admin/users'],
    ['GET', '/admin/overview'],
    ['GET', '/admin/audit'],
    ['PUT', `/admin/users/${me.id}/role`, { role: 'super_admin' }],
    ['PATCH', '/admin/settings', { maintenance: true }],
  ]) {
    const status = await ask(member, method, path, body);
    check(`the API refuses a member ${method} ${path}`, status === 403, String(status));
  }
  const own = await ask(member, 'PATCH', '/users/me', { role: 'super_admin' });
  check('nobody changes their own role in their profile', own === 400, String(own));

  // A role made in the dashboard, given to that member, and working at once.
  await go(boss, '/admin/roles/new');
  await boss.type('input[name="name"]', 'Shop desk');
  await boss.click('input[aria-label="Businesses: Verify"]');
  await press(boss, 'Create role');
  await see(boss, 'Shop desk');
  await go(boss, `/admin/users/${me.id}`);
  await press(boss, 'Change role');
  await boss.select('dialog[open] select[name="role"]', 'custom_shop_desk');
  await press(boss, 'Save role');
  await boss.waitForFunction(() => !document.querySelector('dialog[open] select'));
  await go(member, '/admin/businesses');
  await see(member, 'Tenali Book House');
  check('a new role works on the next request', true);
  await member.click('button[aria-label="Menu"]');
  const menu = await member.$eval('dialog[open]', (el) => el.innerText);
  check(
    'the menu has only what the role includes',
    /Businesses/.test(menu) && !/Users|Hotels|Settings/.test(menu),
    menu,
  );
  await member.screenshot({ path: `${OUT}menu-390.png` });
  await go(member, '/admin/hotels');
  await see(member, "Your role doesn't include this page");
  const hotels = await ask(member, 'GET', '/admin/content/hotels');
  check('the API refuses the sections it does not include', hotels === 403, String(hotels));
  const raise = await ask(member, 'PUT', `/admin/users/${me.id}/role`, { role: 'super_admin' });
  check('a limited role cannot raise itself', raise === 403, String(raise));

  // The limited role does its own job: approve the shop that waits.
  await go(member, '/admin/approvals');
  await press(member, 'Approve');
  await see(member, 'Nothing is waiting for approval');
  check('the role can approve what it is for', true);

  // Suspended: out at once.
  await go(boss, `/admin/users/${me.id}`);
  await press(boss, 'Suspend');
  await boss.type('dialog[open] textarea[name="reason"]', 'Trying the dashboard');
  await press(boss, 'Suspend');
  await see(boss, 'Reactivate');
  const after = await ask(member, 'GET', '/home');
  check('a suspended account is signed out at once', after === 401, String(after));

  // The last Super Admin stays.
  const self = await boss.evaluate(async () => (await (await fetch('/api/v1/auth/me')).json()).data.id);
  const demote = await ask(boss, 'PUT', `/admin/users/${self}/role`, { role: 'user' });
  check('the last Super Admin cannot step down', demote === 403, String(demote));

  // All of it is written down.
  await go(boss, '/admin/audit');
  for (const words of [
    'Suspended an account',
    'Changed a role',
    'Created a role',
    'Tried something not allowed',
  ])
    await see(boss, words);
  check('the audit log has it all', true);
  await boss.screenshot({ path: `${OUT}audit.png` });

  // The frame: a small menu that stays small, search, and charts that answer the pointer.
  await press(boss, 'Make the menu small');
  await boss.reload({ waitUntil: 'networkidle0' });
  const width = await boss.$eval('nav[aria-label="Admin"]', (el) => el.offsetWidth);
  check('the small menu is remembered', width < 80, String(width));
  await boss.type('input[aria-label="Search the admin"]', 'lakshmi');
  await boss.keyboard.press('Enter');
  await see(boss, 'lakshmi@sample.invalid');
  check('search finds people', true);
  await go(boss, '/admin/analytics?range=7d');
  const chart = await boss.$('[aria-label^="Community. Use"]');
  await chart.scrollIntoView();
  await chart.hover();
  const tip = await chart.evaluate((el) => el.innerText);
  check('a chart answers the pointer', /Posts:/.test(tip), tip);
  await boss.screenshot({ path: `${OUT}chart.png` });
} catch (err) {
  failures.push(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  await vite?.close();
  api.kill();
}
for (const failure of failures) console.log(`FAIL ${failure}`);
console.log(`${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
