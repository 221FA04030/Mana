/**
 * One design on every page: opens each route as the browser draws it and measures it against the tokens in
 * client/src/styles/index.css. `node e2e/design.mjs`. Prints a line per page; screenshots go to
 * e2e/output/design/. A route added to routes.jsx and not to ROUTES here is reported as missing.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { SAMPLE_ADMIN } from '../server/dev/sampleData.js';

const PORT = 5191;
const API_PORT = 4192;
const SITE = `http://localhost:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = at('./output/design/');
const WIDTHS = [320, 390, 768, 1280];
const SHOTS = [390, 1280];

const api = spawn(process.execPath, ['dev/sampleServer.js'], {
  cwd: at('../server/'),
  env: { ...process.env, PORT: String(API_PORT), APP_ORIGIN: SITE, TRUST_PROXY: '1' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const ready = new Promise((resolve, reject) => {
  api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
  api.on('exit', (code) => reject(new Error(`the API stopped with code ${code}`)));
});

let cookie;
/** The admin's own requests, so there is something of theirs to open and edit. */
async function call(method, path, body) {
  const response = await fetch(`${SITE}/api/v1${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: SITE, ...(cookie && { cookie }) },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`);
  cookie ??= response.headers.getSetCookie()[0].split(';')[0];
  return (await response.json()).data;
}

const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString();

/** Every pattern in routes.jsx, with the addresses that show its different states. */
async function routes() {
  await call('POST', '/auth/login', SAMPLE_ADMIN);
  const home = await call('GET', '/home'); // first, so what it lists belongs to other people
  const listing = await call('POST', '/listings', {
    type: 'product',
    title: 'Rosewood chair',
    price: 1200,
    condition: 'good',
    locality: 'Morrispet',
    phone: '9876543210',
  });
  const place = await call('POST', '/places', {
    type: 'business',
    name: 'Meena Tailors',
    category: 'Tailoring',
    locality: 'Kothapet',
    address: 'Near the water tank',
  });
  const event = await call('POST', '/events', {
    name: 'Kuchipudi evening',
    startsAt: day(3),
    endsAt: day(4),
    venue: 'Kaviraja Park',
    locality: 'Kothapet',
  });
  await call('PATCH', `/places/${place.id}/review`, { decision: 'approved', version: place.review.version });
  const offer = await call('POST', '/promotions', {
    placement: 'banner',
    targetType: 'place',
    targetId: place.id,
    title: 'Blouse stitching from 250',
    subtitle: 'This week at Meena Tailors',
    tone: 'mint',
    startsAt: day(0).slice(0, 10),
    endsAt: day(7).slice(0, 10),
  });
  const [post] = home.community;
  return {
    '/': ['/'],
    community: ['/community', '/community?q=zzz'],
    'community/new': ['/community/new'],
    'posts/:id': [`/posts/${post.id}`],
    'people/:id': [`/people/${post.author.id}`],
    marketplace: ['/marketplace', '/marketplace?q=zzz'],
    rentals: ['/rentals', '/rentals?type=bike', '/rentals?type=car', '/rentals?type=car&q=zzz'],
    'rentals/new': ['/rentals/new'],
    'rentals/manage': ['/rentals/manage', '/rentals/manage?type=car&status=rejected'],
    bikes: ['/bikes'],
    cars: ['/cars'],
    houses: ['/houses'],
    'listings/new': ['/listings/new', '/listings/new?type=house', '/listings/new?type=car'],
    'listings/:id': [`/listings/${home.marketplace[0].id}`, `/listings/${listing.id}`],
    'listings/:id/edit': [`/listings/${listing.id}/edit`],
    'street-food': ['/street-food'],
    restaurants: ['/restaurants'],
    hotels: ['/hotels'],
    services: ['/services'],
    businesses: ['/businesses'],
    'places/new': ['/places/new', '/places/new?type=hotel'],
    'places/:id': [`/places/${home.food[0].id}`, `/places/${place.id}`],
    'places/:id/edit': [`/places/${place.id}/edit`],
    events: ['/events', '/events?q=zzz'],
    'events/new': ['/events/new'],
    'events/:id': [`/events/${home.events[0].id}`, `/events/${event.id}`],
    'events/:id/edit': [`/events/${event.id}/edit`],
    offers: ['/offers'],
    'offers/new': ['/offers/new'],
    'offers/:id': [`/offers/${home.offers[0].id}`, `/offers/${offer.id}`],
    'offers/:id/edit': [`/offers/${offer.id}/edit`],
    review: ['/review'],
    reports: ['/reports'],
    notifications: ['/notifications'],
    explore: ['/explore'],
    search: ['/search?q=biryani', '/search?q=bike', '/search?q=zzz', '/search'],
    activity: ['/activity', '/activity?tab=places', '/activity?tab=saved'],
    profile: ['/profile'],
    'photo-credits': ['/photo-credits'],
    '*': ['/nope'],
    login: ['/login'],
    signup: ['/signup'],
    'forgot-password': ['/forgot-password'],
    'reset-password': ['/reset-password'],
  };
}

/** Runs in the page: everything drawn that is not one of the design's own values. */
function measure(isMember) {
  const root = getComputedStyle(document.documentElement);
  const token = (name) => root.getPropertyValue(name).trim();
  // Asked of a real element, so a size that follows the screen's width counts as what it is at this one.
  const probe = document.body.appendChild(document.createElement('i'));
  const px = (name) => {
    probe.style.fontSize = `var(${name})`;
    return String(Math.round(parseFloat(getComputedStyle(probe).fontSize) * 10) / 10);
  };
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (colour) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = colour;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data];
  };
  const names = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .flatMap(function flat(rule) {
      return rule.style ? [...rule.style] : [...(rule.cssRules ?? [])].flatMap(flat);
    });
  const colours = [...new Set(names)].filter((n) => /^--color-/.test(n)).map((n) => rgba(token(n)));
  const sizes = [
    'micro',
    'caption',
    'small',
    'body',
    'reading',
    'lead',
    'title',
    'headline',
    'input',
    'welcome',
    'display',
  ].map((n) => px(`--text-${n}`));
  const radii = [px('--radius-control'), px('--radius-card')];
  const fieldHeight = Number(px(isMember ? '--spacing-control' : '--spacing-control-lg'));
  probe.remove();
  const known = (c) => colours.some((k) => [0, 1, 2].every((i) => Math.abs(k[i] - c[i]) <= 1));
  const light = ([r, g, b]) => {
    const [x, y, z] = [r, g, b].map((v) =>
      v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const found = new Set();
  const wrong = (what, el) =>
    found.add(`${what} <${el.tagName.toLowerCase()}> "${(el.innerText ?? '').trim().slice(0, 28)}"`);
  const isSmallest = (el) => el.classList.contains('sr-only') || el.closest('.sr-only');
  const drawn = [...document.querySelectorAll('body *')].filter(
    (el) =>
      el.getClientRects().length && !isSmallest(el) && !el.closest('svg, [inert]') && el.tagName !== 'OPTION',
  );
  for (const el of drawn) {
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (ownText || el.matches('input:not([type=checkbox], [type=file]), select, textarea')) {
      if (!sizes.includes(String(Math.round(parseFloat(style.fontSize) * 10) / 10)))
        wrong(`text size ${style.fontSize}`, el);
      if (!/^"?(Plus Jakarta Sans|Space Mono)/.test(style.fontFamily)) wrong(`font ${style.fontFamily}`, el);
      const ink = rgba(style.color);
      if (!known(ink)) wrong(`text colour ${style.color}`, el);
      // Contrast, wherever the text sits on one plain colour.
      let under = el;
      while (under && rgba(getComputedStyle(under).backgroundColor)[3] < 255) {
        if (getComputedStyle(under).backgroundImage !== 'none') break;
        if (rgba(getComputedStyle(under).backgroundColor)[3] > 0) break;
        under = under.parentElement;
      }
      const ground = under ? rgba(getComputedStyle(under).backgroundColor) : [255, 255, 255, 255];
      if (ground[3] === 255 && !el.closest('[disabled]')) {
        const [a, b] = [light(ink), light(ground)].sort((x, y) => y - x);
        const ratio = (a + 0.05) / (b + 0.05);
        if (ratio < 4.5) wrong(`contrast ${ratio.toFixed(2)}`, el);
      }
    }
    const ground = rgba(style.backgroundColor);
    if (ground[3] === 255 && !known(ground)) wrong(`background ${style.backgroundColor}`, el);
    if (parseFloat(style.borderTopWidth) && !known(rgba(style.borderTopColor)))
      wrong(`border ${style.borderTopColor}`, el);
    const corner = parseFloat(style.borderTopLeftRadius);
    if (corner && corner < Math.min(box.width, box.height) / 2 && !radii.includes(String(corner)))
      wrong(`corner ${corner}px`, el);
    if (el.matches('input:not([type=checkbox], [type=file], [aria-label="Search Tenali"]), select'))
      if (Math.round(box.height) !== fieldHeight) wrong(`field height ${box.height}`, el);
    if (el.matches('textarea') && box.height < 80) wrong(`text box only ${box.height} high`, el);
    if (el.matches('h1, h2')) {
      const size = !el.matches('h1') ? sizes[6] : isMember ? sizes[7] : sizes[9];
      if (Math.abs(parseFloat(style.fontSize) - Number(size)) > 0.1 || style.fontWeight !== '800')
        wrong(`heading ${style.fontSize}/${style.fontWeight}`, el);
    }
  }
  if (document.querySelectorAll('h1').length !== 1) found.add('not exactly one h1');
  if (isMember && !document.querySelector('header form[role=search]')) found.add('no shared header');
  if (
    isMember &&
    [...document.querySelectorAll('nav[aria-label="Main"]')].filter((n) => n.offsetHeight).length !== 1
  )
    found.add('not exactly one main navigation');
  const { scrollWidth, clientWidth } = document.documentElement;
  if (scrollWidth > clientWidth) found.add(`scrolls sideways ${scrollWidth} > ${clientWidth}`);
  return [...found];
}

mkdirSync(OUT, { recursive: true });
process.env.API_URL = `http://localhost:${API_PORT}`;
let vite;
let browser;
let failed = 0;
try {
  const root = at('../client/');
  vite = await createServer({
    root,
    configFile: `${root}vite.config.js`,
    server: { port: PORT },
    logLevel: 'error',
  });
  await Promise.all([ready, vite.listen()]);
  const pages = await routes();

  const source = readFileSync(at('../client/src/app/routes.jsx'), 'utf8');
  for (const [, path] of source.matchAll(/path: '([^']+)'/g))
    if (!pages[path]) {
      failed += 1;
      console.log(`FAIL ${path} is in routes.jsx but not checked here`);
    }

  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const queue = Object.values(pages).flat();
  const order = [...queue];
  const signedOut = ['/login', '/signup', '/forgot-password', '/reset-password'];
  async function worker(n) {
    const [member, visitor] = await Promise.all(
      [true, false].map(async (isMember) => {
        const context = await browser.createBrowserContext();
        const page = await context.newPage();
        await page.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.0.1.${n * 2 + Number(isMember)}` });
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        const [name, value] = cookie.split('=');
        if (isMember) await page.setCookie({ name, value, url: SITE });
        return page;
      }),
    );
    for (let path = queue.shift(); path; path = queue.shift()) {
      const isMember = !signedOut.includes(path);
      const page = isMember ? member : visitor;
      await page.goto(SITE + path, { waitUntil: 'networkidle0' });
      // Fields and buttons that only show once a panel is opened count too.
      await page.$$eval('main details', (all) => all.forEach((d) => (d.open = true)));
      const problems = new Map();
      for (const width of WIDTHS) {
        await page.setViewport({ width, height: 844 });
        for (const problem of await page.evaluate(measure, isMember))
          problems.set(problem, [...(problems.get(problem) ?? []), width]);
        if (SHOTS.includes(width)) {
          const name = path
            .replace(
              /[0-9a-f]{24}/,
              (id) =>
                `id${order.filter((p) => p.split('/')[1] === path.split('/')[1]).findIndex((p) => p.includes(id))}`,
            )
            .replace(/^\/$/, 'home')
            .replace(/[^a-z0-9-]+/gi, '_');
          await page.screenshot({ path: `${OUT}${name}-${width}.png`, fullPage: true });
        }
      }
      if (problems.size) failed += 1;
      console.log(`${problems.size ? 'FAIL' : 'ok  '} ${path}`);
      for (const [problem, widths] of problems) console.log(`       ${problem} @${widths.join(',')}`);
    }
  }
  await Promise.all([0, 1, 2].map(worker));
} catch (err) {
  failed += 1;
  console.log(`FAIL stopped early: ${err.stack}`);
} finally {
  await browser?.close();
  await vite?.close();
  api.kill();
}
console.log(failed ? `${failed} to fix` : 'Every page follows the design');
process.exit(failed ? 1 : 0);
