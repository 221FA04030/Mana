/**
 * What the other checks leave out, on the built site with the real API and its throwaway sample database:
 * every page at eight widths, every button pressed once, every link followed, and whole journeys with photos, edits
 * and deletes. `npm run build` first, then `node e2e/launch.mjs sweep|press|links|journeys [1/3]`.
 * Photo uploads are answered here, so nothing reaches Cloudinary. Screenshots go to e2e/output/launch/.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { SAMPLE_SUPER_ADMIN } from '../server/dev/sampleData.js';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const wanted = process.argv[2];
const KINDS = ['sweep', 'press', 'links', 'journeys'];
/** `press 2/3` takes every third page or journey, so that three can run side by side. */
const [part, parts] = (process.argv[3] ?? '1/1').split('/').map(Number);
const PORT = 4300 + KINDS.indexOf(wanted) * 10 + part;
const share = (all) => all.filter((_, i) => i % parts === part - 1);
const SITE = `http://localhost:${PORT}`;
const OUT = at('./output/launch/');
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PHOTO = at('../client/src/assets/photos/kuchipudi-480.webp');
const WIDTHS = [360, 375, 390, 430, 768, 1024, 1366, 1920];
const LANES = 4;

const failures = new Set();
let passed = 0;
function check(name, ok, detail = '') {
  if (ok) passed += 1;
  else failures.add(`${name} ${detail}`.trim());
}
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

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

let visitors = 0;
/** A signed-in person: `cookie` for a browser and `send` to use the API directly. */
async function person(name, login) {
  visitors += 1;
  const from = `10.1.0.${visitors}`;
  const request = (method, path, body, cookie) =>
    fetch(`${SITE}/api/v1${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': from,
        Origin: SITE,
        ...(cookie && { cookie }),
      },
      body: body && JSON.stringify(body),
    });
  const email = `${name.toLowerCase().replace(/\W/g, '')}@example.com`;
  const response = login
    ? await request('POST', '/auth/login', login)
    : await request('POST', '/auth/register', { name, email, password: 'correct horse' });
  if (!response.ok) throw new Error(`${name}: ${response.status} ${await response.text()}`);
  const [cookie] = response.headers.getSetCookie()[0].split(';');
  const send = async (method, path, body) => {
    const answer = await request(method, path, body, cookie);
    if (!answer.ok) throw new Error(`${method} ${path}: ${answer.status} ${await answer.text()}`);
    return answer.status === 204 ? null : (await answer.json()).data;
  };
  return { name, email, cookie, from, send };
}

let browser;
async function openPage(who, { width = 390, allow = [] } = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport({ width, height: width < 800 ? 844 : 900 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (who) {
    const [name, value] = who.cookie.split('=');
    await page.setCookie({ name, value, url: SITE });
  }
  const where = () =>
    page
      .url()
      .replace(SITE, '')
      .replace(/[0-9a-f]{24}/g, ':id');
  waiting.set(page, new Set());
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) waiting.get(page).clear();
    waiting.get(page).add(r);
  });
  for (const over of ['requestfinished', 'requestfailed']) page.on(over, (r) => waiting.get(page).delete(r));
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const { hostname } = new URL(request.url().startsWith('http') ? request.url() : SITE);
    if (hostname === 'api.cloudinary.com')
      return request.respond({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' });
    if (hostname === 'res.cloudinary.com')
      return request.respond({ status: 200, contentType: 'image/webp', body: readFileSync(PHOTO) });
    if (hostname !== 'localhost') return request.abort();
    // Only for our own server: Cloudinary's answer above would not allow this header.
    return request.continue({
      headers: { ...request.headers(), 'X-Forwarded-For': who?.from ?? '10.2.0.1' },
    });
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !allow.includes(r.status()))
      failures.add(
        `${r.status()} ${r.request().method()} ${r
          .url()
          .replace(SITE, '')
          .replace(/[0-9a-f]{24}/g, ':id')} on ${where()}`,
      );
  });
  page.on('console', (m) => {
    if (
      ['error', 'warn'].includes(m.type()) &&
      !/Failed to load resource|Not allowed to launch 'tel:'/.test(m.text())
    )
      failures.add(`console ${m.type()} on ${where()}: ${m.text().slice(0, 200)}`);
  });
  page.on('pageerror', (e) => failures.add(`page error on ${where()}: ${e.message}`));
  return page;
}
const waiting = new WeakMap(); // each page's requests still on their way
/** Until nothing has been on its way for a moment. Puppeteer's own wait counts requests a reload has dropped. */
async function settled(page) {
  const until = Date.now() + 15_000;
  for (let quiet = 0; quiet < 4 && Date.now() < until; quiet = waiting.get(page).size ? 0 : quiet + 1)
    await pause(50);
}
async function go(page, path) {
  await page.goto(SITE + path, { waitUntil: 'load' });
  await page.waitForSelector('h1', { timeout: 8000 });
  await settled(page);
}
const see = (page, words) =>
  page
    .waitForFunction(
      (w) => document.body.innerText.toLowerCase().includes(w.toLowerCase()),
      { timeout: 7000 },
      words,
    )
    .catch(async () => {
      const text = await page.evaluate(() => document.body.innerText.slice(0, 500).replace(/\s+/g, ' '));
      throw new Error(`"${words}" is not on ${page.url().replace(SITE, '')}: ${text}`);
    });

/** Everything there is to open, with things of this person's own in every state. */
async function addresses(owner, admin) {
  const home = await admin.send('GET', '/home');
  const phone = '9876543210';
  const locality = 'Kothapet';
  const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString();
  const long =
    'Very long name without any end in sight for a lovely thing from Tenali that keeps going'.slice(0, 95);
  const [listing, bike, car, house] = await Promise.all(
    [
      { type: 'product', title: long, price: 999999999, condition: 'good' },
      { type: 'bike', title: 'Honda Activa', price: 350 },
      { type: 'car', title: 'Swift', price: 1500, seats: 5, ac: true, driver: 'both' },
      { type: 'house', title: 'Bright flat', price: 9000, kind: 'flat', bedrooms: 2, suits: 'family' },
    ].map((body) => owner.send('POST', '/listings', { ...body, phone, locality })),
  );
  const place = await owner.send('POST', '/places', {
    type: 'service',
    name: 'Ravi Electricals',
    category: 'Electrician',
    phone,
    locality,
  });
  const event = await owner.send('POST', '/events', {
    name: 'Kite day',
    startsAt: day(3),
    endsAt: day(4),
    venue: 'Park',
    locality,
  });
  const offer = await owner.send('POST', '/promotions', {
    placement: 'offer',
    title: 'Half price dosa',
    subtitle: 'All week',
    businessName: 'Sai Tiffins',
    phone,
    locality,
    startsAt: day(0).slice(0, 10),
    endsAt: day(7).slice(0, 10),
  });
  const post = await owner.send('POST', '/posts', {
    text: `${'A'.repeat(300)} and https://example.com/${'x'.repeat(120)}`,
    locality,
  });
  const theirs = (list, base) => list.slice(0, 1).map(({ id }) => `/${base}/${id}`);
  const service = home.services[0];
  return [
    '/',
    '/community',
    '/community/new',
    '/marketplace',
    '/rentals',
    '/rentals?type=bike',
    '/rentals?type=car',
    '/rentals/new',
    '/houses',
    '/street-food',
    '/restaurants',
    '/hotels',
    '/services',
    '/businesses',
    '/events',
    '/offers',
    '/ads',
    '/promotions',
    '/promotions/new',
    ...['', '?type=product', '?type=bike', '?type=car', '?type=house'].map((q) => `/listings/new${q}`),
    '/street-food/new',
    '/jobs',
    '/jobs/new',
    '/privacy',
    '/terms',
    '/delete-account',
    ...['', '?type=restaurant', '?type=hotel', '?type=service', '?type=business'].map(
      (q) => `/places/new${q}`,
    ),
    '/events/new',
    '/offers/new',
    '/ads/new',
    '/explore',
    '/search',
    '/search?q=biryani',
    '/search?q=zzzz',
    '/marketplace?q=zzzz',
    '/activity',
    '/activity?tab=posts',
    '/activity?tab=places',
    '/activity?tab=events',
    '/activity?tab=saved',
    '/notifications',
    '/profile',
    '/profile/edit',
    '/profile/security',
    '/profile/permissions',
    '/help',
    '/about',
    '/photo-credits',
    '/nope',
    `/posts/${post.id}`,
    `/posts/${home.community[0].id}`,
    `/people/${home.community[0].author.id}`,
    ...[listing, bike, car, house].flatMap(({ id }) => [`/listings/${id}`, `/listings/${id}/edit`]),
    `/submissions/listing/${bike.id}`,
    `/places/${place.id}`,
    `/places/${place.id}/edit`,
    `/submissions/place/${place.id}`,
    `/events/${event.id}`,
    `/events/${event.id}/edit`,
    `/offers/${offer.id}`,
    `/offers/${offer.id}/edit`,
    ...theirs(home.marketplace, 'listings'),
    ...theirs(home.homes, 'listings'),
    ...['bike', 'car'].flatMap((type) =>
      theirs(
        home.rides.filter((r) => r.type === type),
        'listings',
      ),
    ),
    ...theirs(
      home.food.filter((item) => item.type !== 'street-food'),
      'places',
    ),
    ...theirs(
      home.food.filter((item) => item.type === 'street-food'),
      'street-food',
    ),
    ...theirs(await owner.send('GET', '/jobs'), 'jobs'),
    ...theirs(home.stays, 'places'),
    ...theirs(home.businesses, 'places'),
    `/places/${service.id}`,
    ...theirs(home.events, 'events'),
    ...theirs(home.offers, 'offers'),
  ];
}
const nameOf = (path) => path.replace(/[0-9a-f]{24}/, ':id');

/** Runs in the page: what sticks out, is cut off, covers something else or did not load. */
function look() {
  const found = [];
  const words = (el) => (el.getAttribute('aria-label') ?? el.innerText ?? el.name ?? '').trim().slice(0, 40);
  const over = document.documentElement.scrollWidth - innerWidth;
  if (over > 0) found.push(`scrolls sideways by ${over}`);
  const shown = (el) =>
    el.checkVisibility({ visibilityProperty: true }) &&
    !el.closest('.sr-only, [aria-hidden="true"], [inert]');
  const scrolls = (el) => {
    for (let up = el.parentElement; up; up = up.parentElement)
      if (/auto|scroll/.test(getComputedStyle(up).overflowX) && up.scrollWidth > up.clientWidth) return true;
    return false;
  };
  for (const el of document.querySelectorAll('a, button, input, select, textarea')) {
    if (!shown(el) || el.type === 'file') continue;
    const box = el.getBoundingClientRect();
    if (box.width < 2 || scrolls(el)) continue;
    if (box.right > innerWidth + 1 || box.left < -1) found.push(`outside the screen: ${words(el)}`);
    if (
      el.matches('button, a') &&
      el.innerText.trim() &&
      getComputedStyle(el).overflow !== 'hidden' &&
      el.scrollWidth > el.clientWidth + 2 &&
      getComputedStyle(el).display !== 'inline'
    )
      found.push(`words wider than their button: ${words(el)}`);
  }
  for (const img of document.images)
    if (shown(img) && img.complete && !img.naturalWidth) found.push(`broken picture ${img.src}`);
  const h1 = document.querySelectorAll('h1').length;
  if (h1 !== 1) found.push(`${h1} main headings`);
  return [...new Set(found)];
}

async function inLanes(items, open, work) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: LANES }, async (_, lane) => {
      const tools = await open(lane);
      for (let item = queue.shift(); item; item = queue.shift())
        await work(item, tools).catch((err) =>
          failures.add(`${nameOf(item)} stopped: ${err.message.split('\n')[0]}`),
        );
    }),
  );
}

async function sweep(paths, owner) {
  await inLanes(
    paths,
    () => openPage(owner, { allow: [404] }),
    async (path, page) => {
      await go(page, path);
      await page.$$eval('main img', (all) => all.forEach((img) => (img.loading = 'eager')));
      for (const width of WIDTHS) {
        await page.setViewport({ width, height: width < 800 ? 844 : 900 });
        await pause(60);
        const problems = await page.evaluate(look);
        check(`${nameOf(path)} at ${width}:`, !problems.length, problems.join('; '));
        if ([390, 1366].includes(width)) {
          await settled(page);
          const file = nameOf(path).replace(/\W+/g, '_').slice(0, 60) || 'home';
          await page.screenshot({
            path: `${OUT}${paths.indexOf(path)}-${file}-${width}.png`,
            fullPage: true,
          });
        }
      }
    },
  );
  console.log(`${paths.length} pages at ${WIDTHS.length} widths`);
}

/** Runs in the page: the buttons to press, each kind once. The bars are the same everywhere, so Home answers for them. */
function buttonsOf(isHome) {
  const seen = new Set();
  return [...document.querySelectorAll('button, summary, [role="button"], [role="tab"]')].flatMap((el, i) => {
    if (!el.checkVisibility({ visibilityProperty: true }) || el.disabled || el.closest('[inert]')) return [];
    if (!isHome && el.closest('header:has([aria-label="Menu"])')) return [];
    const label = (el.getAttribute('aria-label') ?? el.innerText ?? '').trim().replace(/\s+/g, ' ');
    // Fifty cards have the same heart: one of them will do.
    const kind = `${el.className}|${label.replace(/^(Save|Like) .*/, '$1').replace(/\d+/g, 'n')}`;
    if (seen.has(kind)) return [];
    seen.add(kind);
    return [{ i, label: label.slice(0, 50) || '(no name)' }];
  });
}

async function pressAll(paths, owner) {
  let pressed = 0;
  let newcomers = 0;
  const again = () => person(owner.name, { email: owner.email, password: 'correct horse' });
  await inLanes(
    paths,
    // Its own session, as one of the buttons ends it.
    async () => ({ page: await openPage(await again(), { allow: [400, 401, 404] }) }),
    async (path, lane) => {
      let { page } = lane;
      // These can end every session of the person, so they get someone of their own.
      const isOwn = path.startsWith('/profile');
      const next = () =>
        isOwn
          ? person(`Presser ${(newcomers += 1)}`).then((who) => openPage(who, { allow: [400, 401, 404] }))
          : again().then((who) => openPage(who, { allow: [400, 401, 404] }));
      if (isOwn) page = await next();
      await go(page, path);
      const buttons = await page.evaluate(buttonsOf, path === '/');
      for (const { i, label } of buttons) {
        await go(page, path);
        await page.evaluate((n) => {
          const el = document.querySelectorAll('button, summary, [role="button"], [role="tab"]')[n];
          el.scrollIntoView({ block: 'center' });
          window.__effects = [];
          const note = (what) => window.__effects.push(what);
          new MutationObserver(() => note('page')).observe(document.documentElement, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: [
              'aria-pressed',
              'aria-expanded',
              'aria-current',
              'open',
              'hidden',
              'type',
              'disabled',
              'aria-invalid',
              'aria-label',
            ],
          });
          for (const event of ['scroll', 'toggle']) document.addEventListener(event, () => note(event), true);
          document.addEventListener(
            'focusin',
            ({ target }) => target.matches('input, textarea') && note('cursor'),
          );
          window.open = () => (note('window'), null);
          HTMLInputElement.prototype.click = function () {
            note('file chooser');
          };
          navigator.share = async () => note('share');
          navigator.clipboard.writeText = async () => note('copy');
          window.__before = location.href;
        }, i);
        await pause(80);
        await page.evaluate(() => (window.__effects.length = 0));
        const button = await page.evaluateHandle(
          (n) => document.querySelectorAll('button, summary, [role="button"], [role="tab"]')[n],
          i,
        );
        await button.click().catch(() => button.evaluate((el) => el.click()));
        const isAlive = await page
          .waitForFunction(
            () => !window.__effects || window.__effects.length || location.href !== window.__before,
            { timeout: 1500 },
          )
          .then(
            () => true,
            () => false,
          );
        const effect = await page
          .evaluate(() => [...new Set(window.__effects ?? ['new page'])].join('+'))
          .catch(() => 'new page');
        pressed += 1;
        console.log(`${isAlive ? 'ok  ' : 'DEAD'} ${nameOf(path)} | ${label} | ${effect}`);
        // The slide already on show and the filter already chosen have nothing left to do.
        const isOn = await button
          .evaluate(
            (el) =>
              ['true', 'page', 'step'].includes(el.getAttribute('aria-current')) ||
              el.getAttribute('aria-pressed') === 'true' ||
              el.getAttribute('aria-selected') === 'true',
          )
          .catch(() => false);
        check(`${nameOf(path)}: "${label}" does something`, isAlive || isOn);
        const { data } = await page.evaluate(async () => (await fetch('/api/v1/auth/me')).json());
        if (!data) {
          check(`${nameOf(path)}: "${label}" signs out`, /^sign out|^log out/i.test(label));
          page = await next();
          if (!isOwn) lane.page = page;
        }
        // Chrome now asks whether to open the phone app, and keeps this tab's input until someone answers.
        if (label === 'Call Owner') {
          page = await next();
          lane.page = page;
        }
      }
    },
  );
  console.log(`${pressed} buttons pressed on ${paths.length} pages`);
}

async function followLinks(paths, owner) {
  const links = new Map();
  const outside = new Set();
  await inLanes(
    paths,
    () => openPage(owner, { allow: [404] }),
    async (path, page) => {
      await go(page, path);
      for (const href of await page.$$eval('a[href]', (all) => all.map((a) => a.href))) {
        if (!href.startsWith(SITE)) outside.add(href.split('?')[0]);
        else if (!links.has(href.replace(SITE, ''))) links.set(href.replace(SITE, ''), nameOf(path));
      }
    },
  );
  await inLanes(
    [...links.keys()],
    () => openPage(owner, { allow: [404] }),
    async (path, page) => {
      await go(page, path.split('#')[0]);
      const text = await page.evaluate(() => document.body.innerText);
      check(
        `link ${nameOf(path)} from ${links.get(path)} works`,
        path.startsWith('/nope') ||
          !/couldn't find that page|no longer here|Something went wrong|didn't load/i.test(text),
      );
    },
  );
  console.log(`${links.size} different links followed; outside: ${[...outside].slice(0, 30).join(' ')}`);
}

const fillIn = (page, values) =>
  page.evaluate((all) => {
    for (const [name, value] of Object.entries(all)) {
      const fields = [...document.querySelectorAll(`main form [name="${name}"]`)];
      if (!fields.length) throw new Error(`no field ${name}`);
      const radio = fields.find((f) => f.type === 'radio' && f.value === value);
      if (radio) {
        radio.click();
        continue;
      }
      const [el] = fields;
      const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value');
      set.call(el, value);
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      if (el.value !== value) throw new Error(`${name} does not take ${value}`);
    }
  }, values);
async function press(page, name) {
  await page
    .waitForFunction(
      (n) =>
        [...document.querySelectorAll('button, a')].some(
          (b) =>
            b.checkVisibility() && !b.disabled && (b.getAttribute('aria-label') ?? b.innerText).trim() === n,
        ),
      { timeout: 7000 },
      name,
    )
    .catch(() => {
      throw new Error(`no button "${name}" on ${page.url().replace(SITE, '')}`);
    });
  await page.evaluate((n) => {
    const all = [...document.querySelectorAll('button, a')].filter(
      (b) => b.checkVisibility() && !b.disabled && (b.getAttribute('aria-label') ?? b.innerText).trim() === n,
    );
    (all.find((b) => b.closest('dialog[open]')) ?? all[0]).click();
  }, name);
}
/** Adds photos through the form's own file box. */
async function addPhotos(page, count) {
  const input = await page.waitForSelector('main input[type="file"]');
  await input.uploadFile(...Array(count).fill(PHOTO));
  await page.waitForFunction(
    (n) => document.querySelectorAll('main form img[src^="blob:"]').length === n,
    { timeout: 8000 },
    count,
  );
}
const submitName = (page) => page.$eval('main form button[type="submit"]', (b) => b.innerText.trim());
/** Goes through every step; pressing twice at the end must send once. */
async function sendForm(page) {
  for (let name = await submitName(page); name.startsWith('Next'); name = await submitName(page)) {
    await pause(600);
    await press(page, name);
    await page
      .waitForFunction(
        (old) => document.querySelector('main form button[type="submit"]').innerText.trim() !== old,
        { timeout: 5000 },
        name,
      )
      .catch(async () => {
        throw new Error(
          `stuck at ${name}: ${await page.$$eval('main form [aria-invalid="true"]', (all) => all.map((e) => e.name).join())}`,
        );
      });
  }
  await pause(600);
  await page.evaluate(() => {
    const button = document.querySelector('main form button[type="submit"]');
    button.click();
    button.click();
  });
}

const boxTime = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 16);
/** [name, form, values, list with ?q=, changed field, list the API gives of one's own, API path] */
const MADE = [
  [
    'product',
    '/listings/new?type=product',
    {
      title: 'Teak almirah',
      price: '4500',
      category: 'furniture',
      condition: 'good',
      description: 'Two doors',
      locality: 'Morrispet',
      phone: '98765 43210',
    },
    '/marketplace',
    'title',
    '/listings',
  ],
  [
    'bike',
    '/listings/new?type=bike',
    {
      title: 'Pulsar one fifty',
      price: '450',
      brand: 'Bajaj',
      kind: 'motorcycle',
      locality: 'Kothapet',
      phone: '9876543210',
    },
    '/rentals?type=bike',
    'title',
    '/listings',
  ],
  [
    'car',
    '/listings/new?type=car',
    {
      title: 'Innova seven',
      price: '2900',
      brand: 'Toyota',
      kind: 'suv',
      fuel: 'diesel',
      gearbox: 'manual',
      seats: '7',
      driver: 'both',
      locality: 'Kothapet',
      phone: '9876543210',
    },
    '/rentals?type=car',
    'title',
    '/listings',
  ],
  [
    'house',
    '/listings/new?type=house',
    {
      title: 'Sunny corner flat',
      price: '9000',
      kind: 'flat',
      bedrooms: '2',
      suits: 'family',
      locality: 'Kothapet',
      phone: '9876543210',
    },
    '/houses',
    'title',
    '/listings',
  ],
  [
    'street food',
    '/street-food/new',
    { name: 'Chintu Punugulu', category: 'tiffins', locality: 'Kothapet', address: 'Bus stand' },
    '/street-food',
    'name',
    '/street-food',
  ],
  [
    'restaurant',
    '/places/new?type=restaurant',
    { name: 'Krishna Mess', category: 'Andhra meals', locality: 'Kothapet', address: 'Main road' },
    '/restaurants',
    'name',
    '/places',
  ],
  [
    'hotel',
    '/places/new?type=hotel',
    { name: 'Canal Lodge', category: 'Lodge', locality: 'Kothapet', address: 'Canal road' },
    '/hotels',
    'name',
    '/places',
  ],
  [
    'service',
    '/places/new?type=service',
    { name: 'Kiran Plumbing', category: 'Plumber', locality: 'Kothapet', phone: '9876543210' },
    '/services',
    'name',
    '/places',
  ],
  [
    'business',
    '/places/new?type=business',
    { name: 'Lakshmi Silks', category: 'Sarees', locality: 'Kothapet', address: 'Gandhi Chowk' },
    '/businesses',
    'name',
    '/places',
  ],
  [
    'event',
    '/events/new',
    {
      name: 'Kuchipudi evening',
      startsAt: boxTime(3),
      endsAt: boxTime(3.2),
      venue: 'Kaviraja Park',
      locality: 'Kothapet',
    },
    '/events',
    'name',
    '/events',
  ],
  [
    'offer',
    '/offers/new',
    {
      title: 'Ten percent off dosa',
      subtitle: 'Weekday mornings',
      businessName: 'Sai Tiffins',
      locality: 'Kothapet',
      phone: '9876543210',
      endsAt: boxTime(7).slice(0, 10),
    },
    '/offers',
    'title',
    '/promotions',
  ],
  [
    'advertisement',
    '/ads/new',
    {
      title: 'Festive silks',
      subtitle: 'On Main Road',
      businessName: 'Lakshmi Silks',
      link: 'example.com',
      endsAt: boxTime(7).slice(0, 10),
    },
    '/ads',
    'title',
    '/promotions',
  ],
];
const PAGE_OF = {
  '/listings': 'listings',
  '/places': 'places',
  '/events': 'events',
  '/promotions': 'offers',
  '/street-food': 'street-food',
};
const KIND_OF = {
  '/listings': 'listing',
  '/places': 'place',
  '/events': 'event',
  '/promotions': 'promotion',
  '/street-food': 'stall',
};

/** Add with photos, approve, find, open, save, change, delete: as three people, all through the pages. */
async function lifeOf([name, form, values, list, titleField, path], [seller, , admin], [mine, theirs]) {
  const title = values[titleField];
  const q = `${list}${list.includes('?') ? '&' : '?'}q=${encodeURIComponent(title)}`;
  const approve = async (id) => {
    const { data: doc } = { data: await admin.send('GET', `${path}/${id}`) };
    if (path === '/listings') {
      if (doc.status === 'active') return;
      const module = { product: 'marketplace', bike: 'bikes', car: 'cars', house: 'houses' }[doc.type];
      const { version } = await admin.send('GET', `/admin/content/${module}/${id}`);
      await admin.send('POST', `/admin/content/${module}/${id}/status`, { step: 'approve', version });
    } else
      await admin.send('PATCH', `${path}/${id}/review`, {
        decision: 'approved',
        version: doc.review.version,
      });
  };
  await go(mine, form);
  await mine.waitForSelector(`main form [name="${titleField}"]`);
  await fillIn(mine, values);
  const count = path === '/promotions' ? 1 : 2;
  await addPhotos(mine, count);
  await sendForm(mine);
  await mine.waitForFunction(() => location.pathname.startsWith('/submissions/'), { timeout: 8000 });
  await settled(mine);
  const own = (await seller.send('GET', `${path}/mine`)).filter(
    (item) => (item.title ?? item.name) === title,
  );
  check(`${name}: two quick presses add one`, own.length === 1, String(own.length));
  const { id } = own[0];
  check(`${name}: keeps its photos`, (await seller.send('GET', `${path}/${id}`)).photos.length === count);
  await approve(id);

  await go(theirs, q);
  await see(theirs, title);
  const link = `main a[href="/${PAGE_OF[path]}/${id}"]`;
  await theirs.waitForSelector(link);
  await theirs.$eval(link, (a) => a.click());
  await theirs.waitForFunction((p) => location.pathname === p, {}, `/${PAGE_OF[path]}/${id}`);
  await settled(theirs);
  await see(theirs, title);
  check(`${name}: found and opened`, true);
  const words = await theirs.evaluate(() => document.querySelector('main').innerText);
  check(`${name}: others get no owner's tools`, !/^(Edit|Delete)$/m.test(words));
  if (path !== '/promotions') {
    if (name === 'service') await press(theirs, 'More'); // saving is behind the three dots
    await theirs.evaluate(() =>
      [
        ...document.querySelectorAll(
          'main button[aria-pressed="false"], dialog[open] button[aria-pressed="false"]',
        ),
      ]
        .find((b) => /^Save/.test(b.getAttribute('aria-label') ?? b.innerText.trim()))
        ?.click(),
    );
    await see(theirs, 'Added to your saved items');
    await go(theirs, '/activity?tab=saved');
    await see(theirs, title);
    check(`${name}: saved and listed`, true);
  }

  await go(mine, `/${PAGE_OF[path]}/${id}/edit`);
  await mine.waitForSelector(`main form [name="${titleField}"]`);
  await fillIn(mine, { [titleField]: `${title} new` });
  await sendForm(mine);
  await mine.waitForFunction(() => !location.pathname.endsWith('/edit'), { timeout: 8000 });
  const after = await seller.send('GET', `${path}/${id}`);
  check(`${name}: an edit is kept`, (after.title ?? after.name) === `${title} new`);
  check(`${name}: an edit keeps the photos`, after.photos.length === count, String(after.photos.length));
  for (const field of Object.keys(values).filter((f) =>
    ['description', 'locality', 'address', 'venue'].includes(f),
  ))
    check(`${name}: an edit keeps ${field}`, after[field] === values[field], String(after[field]));

  await go(mine, `/submissions/${KIND_OF[path]}/${id}`);
  await see(mine, `${title} new`);
  await go(mine, `/${PAGE_OF[path]}/${id}`);
  await press(mine, 'Delete');
  await press(mine, 'Yes, delete');
  await mine.waitForFunction((gone) => !location.pathname.includes(gone), { timeout: 8000 }, id);
  await settled(mine);
  check(`${name}: deleted`, !(await seller.send('GET', `${path}/mine`)).some((item) => item.id === id));
  await go(theirs, '/activity?tab=saved');
  check(
    `${name}: gone from what others saved`,
    !(await theirs.evaluate(() => document.body.innerText)).includes(title),
  );
}

async function communityJourney([seller, buyer], [mine, theirs]) {
  await go(mine, '/community/new');
  await fillIn(mine, {
    text: 'Lost a blue umbrella near the canal',
    topic: 'lost_found',
    locality: 'Kothapet',
  });
  await addPhotos(mine, 2);
  await mine.evaluate(() => {
    const b = document.querySelector('main form button[type="submit"]');
    b.click();
    b.click();
  });
  await mine.waitForFunction(() => location.pathname.startsWith('/posts/'), { timeout: 8000 });
  const path = new URL(mine.url()).pathname;
  await see(mine, 'People can discover your post');
  const me = await seller.send('GET', '/auth/me');
  const posts = await seller.send('GET', `/posts?author=${me.id}&q=umbrella`);
  check('post: two quick presses post once', posts.length === 1, String(posts.length));
  check('post: keeps its photos', posts[0].photoCount === 2);
  await go(theirs, '/community?q=umbrella');
  await see(theirs, 'blue umbrella');
  await go(theirs, path);
  for (const [before, after] of [
    [0, 1],
    [1, 0],
    [0, 1],
  ]) {
    await press(theirs, `Like, ${before} so far`);
    await theirs.waitForSelector(`button[aria-label="Like, ${after} so far"]:not([disabled])`, {
      timeout: 5000,
    });
  }
  check('post: like, unlike, like again', true);
  await theirs.type('main input[name="text"]', 'I saw it at the tea stall <script>alert(1)</script>');
  await press(theirs, 'Send');
  await see(theirs, '<script>alert(1)</script>');
  check('post: markup in a comment is only words', true);
  await theirs.evaluate(() => {
    window.__shared = null;
    navigator.share = async (what) => {
      window.__shared = what.url;
    };
  });
  await press(theirs, 'Share');
  await theirs.waitForFunction((p) => window.__shared?.endsWith(p), { timeout: 4000 }, path);
  check('post: share gives its address', true);
  await go(theirs, '/activity');
  const tabs = await theirs.$$eval('main a, main button', (all) => all.map((a) => a.innerText.trim()));
  check('post: My Activity opens', tabs.length > 0);
  await go(theirs, path);
  await press(theirs, 'Delete');
  await press(theirs, 'Yes, delete');
  await see(theirs, 'No comments yet');
  check('post: own comment deleted', (await buyer.send('GET', `/posts/${posts[0].id}`)).commentCount === 0);
  await go(mine, path);
  await press(mine, 'Delete');
  await press(mine, 'Yes, delete');
  await mine.waitForFunction(() => location.pathname === '/community', { timeout: 6000 });
  await settled(mine);
  check('post: deleted', !(await mine.evaluate(() => document.body.innerText)).includes('blue umbrella'));
}

async function serviceJourney([, buyer], [, theirs]) {
  const [service] = await buyer.send('GET', '/places?type=service');
  await go(theirs, `/places/${service.id}`);
  await press(theirs, 'Write a review');
  await press(theirs, 'Post review');
  await see(theirs, 'Choose how many stars');
  await theirs.$eval('main input[name="rating"][value="4"]', (r) => r.click());
  await theirs.type('main textarea[name="text"]', 'Came on time');
  await press(theirs, 'Post review');
  await see(theirs, 'Your review');
  await press(theirs, 'Edit');
  await theirs.$eval('main input[name="rating"][value="5"]', (r) => r.click());
  await press(theirs, 'Save changes');
  await see(theirs, 'Edited');
  const reviewed = await buyer.send('GET', `/places/${service.id}`);
  check('service: a review is written and changed', reviewed.myReview?.rating === 5);
  await press(theirs, 'Delete');
  await press(theirs, 'Yes, delete');
  await theirs.waitForFunction(
    () => [...document.querySelectorAll('main button')].some((b) => b.innerText.trim() === 'Write a review'),
    { timeout: 6000 },
  );
  check('service: a review is deleted', (await buyer.send('GET', `/places/${service.id}`)).myReview === null);
}

async function contactJourney([, buyer], [, theirs]) {
  const home = await buyer.send('GET', '/home');
  for (const [name, item] of [
    ['product', home.marketplace[0]],
    ['bike', home.rides.find((r) => r.type === 'bike')],
    ['car', home.rides.find((r) => r.type === 'car')],
  ]) {
    await go(theirs, `/listings/${item.id}`);
    await press(theirs, name === 'product' ? 'Show phone number' : 'Call Owner');
    await theirs.waitForSelector('main a[href^="tel:+91"]', { timeout: 6000 });
    check(`${name}: call and WhatsApp`, Boolean(await theirs.$('main a[href^="https://wa.me/91"]')));
  }
}

mkdirSync(OUT, { recursive: true });
try {
  if (!KINDS.includes(wanted)) throw new Error('Say which: sweep, press, links or journeys');
  await ready;
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const [owner, admin] = [await person('Omkar Owner'), await person('Super Admin', SAMPLE_SUPER_ADMIN)];
  if (wanted === 'journeys') {
    const jobs = [
      ...MADE.map((made) => [made[0], (...all) => lifeOf(made, ...all)]),
      ['community', communityJourney],
      ['service review', serviceJourney],
      ['contact', contactJourney],
    ];
    await inLanes(
      share(jobs).map(([name]) => name),
      async (lane) => {
        const people = [await person(`Seller ${lane}`), await person(`Buyer ${lane}`), admin];
        return [
          people,
          [await openPage(people[0], { allow: [400] }), await openPage(people[1], { allow: [400, 404] })],
        ];
      },
      async (name, [people, pages]) => {
        await jobs
          .find(([n]) => n === name)[1](people, pages)
          .catch(async (err) => {
            await pages[0].screenshot({ path: `${OUT}failed-${name}-owner.png`, fullPage: true });
            await pages[1].screenshot({ path: `${OUT}failed-${name}-other.png`, fullPage: true });
            throw err;
          });
        console.log(`done ${name}`);
      },
    );
  } else {
    const paths = (await addresses(owner, admin)).filter(
      (path) => !process.env.ONLY || nameOf(path) === process.env.ONLY,
    );
    if (wanted === 'sweep') await sweep(share(paths), owner);
    if (wanted === 'press') await pressAll(share(paths), owner);
    if (wanted === 'links') await followLinks(paths, owner);
  }
} catch (err) {
  failures.add(`stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  api.kill();
}
console.log(`${passed} checks passed, ${failures.size} failed`);
for (const failure of failures) console.log(`FAIL ${failure}`);
process.exit(failures.size ? 1 : 0);
