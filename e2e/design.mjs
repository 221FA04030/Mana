/**
 * One design on every page: opens each route as the browser draws it and measures it against the tokens in
 * client/src/styles/index.css. `node e2e/design.mjs`. Prints a line per page; screenshots go to
 * e2e/output/design/. A route added to routes.jsx or AdminApp.jsx and not here is reported as missing.
 * `node e2e/design.mjs site` and `node e2e/design.mjs admin` check one half each, and can run side by side.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import {
  APPLY_BY,
  EMPLOYMENT_TYPES,
  EXPERIENCE,
  JOB_CATEGORIES,
} from '../server/src/modules/jobs/job.model.js';
import { SAMPLE_ADMIN, SAMPLE_SUPER_ADMIN } from '../server/dev/sampleData.js';

const part = process.argv[2] ?? 'all';
const PORT = part === 'admin' ? 5195 : 5191;
const API_PORT = part === 'admin' ? 4196 : 4192;
const SITE = `http://localhost:${PORT}`;
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const OUT = at('./output/design/');
const WIDTHS = [320, 390, 768, 1280];
const ADMIN_WIDTHS = [320, 360, 390, 430, 768, 1366, 1920];
const SHOTS = [390, 1280, 1366];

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
let staffCookie;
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
  const stall = await call('POST', '/street-food', {
    name: 'Chintu Punugulu',
    category: 'tiffins',
    items: [{ name: 'Punugulu', price: 40 }],
    locality: 'Kothapet',
    address: 'Bus stand',
  });
  const job = await call('POST', '/jobs', {
    title: 'Tailor wanted',
    company: 'Meena Tailors',
    category: JOB_CATEGORIES[0],
    description: 'Stitching blouses and shirts, six days a week.',
    experience: EXPERIENCE[0],
    employmentType: EMPLOYMENT_TYPES[0],
    salaryFrom: 12000,
    locality: 'Kothapet',
    phone: '9876543210',
    applyBy: APPLY_BY[0],
  });
  const post = await call('POST', '/posts', { text: 'Is the library open today?', locality: 'Kothapet' });
  const own = cookie;
  cookie = undefined;
  await call('POST', '/auth/login', SAMPLE_SUPER_ADMIN);
  const announcement = await call('POST', '/admin/announcements', {
    title: 'Library closed on Monday',
    body: 'It opens again on Tuesday at 9 AM.',
    audience: { kind: 'everyone' },
  });
  cookie = own;
  const [theirPost] = home.community;
  const [theirJob] = await call('GET', '/jobs');
  const made = { post: post.id, listing: listing.id, place: place.id, event: event.id, offer: offer.id };
  const site = {
    '/': ['/'],
    community: ['/community', '/community?q=zzz'],
    'community/new': ['/community/new'],
    'posts/:id': [`/posts/${theirPost.id}`, `/posts/${post.id}`],
    'posts/:id/edit': [`/posts/${post.id}/edit`],
    'people/:id': [`/people/${theirPost.author.id}`],
    marketplace: ['/marketplace', '/marketplace?q=zzz'],
    rentals: ['/rentals', '/rentals?type=bike', '/rentals?type=car', '/rentals?type=car&q=zzz'],
    'rentals/new': ['/rentals/new'],
    bikes: ['/bikes'],
    cars: ['/cars'],
    houses: ['/houses'],
    'listings/new': ['/listings/new', '/listings/new?type=house', '/listings/new?type=car'],
    'listings/:id': [`/listings/${home.marketplace[0].id}`, `/listings/${listing.id}`],
    'listings/:id/edit': [`/listings/${listing.id}/edit`],
    'street-food': ['/street-food'],
    'street-food/new': ['/street-food/new'],
    'street-food/:id': [
      `/street-food/${home.food.find((item) => item.type === 'street-food').id}`,
      `/street-food/${stall.id}`,
    ],
    'street-food/:id/edit': [`/street-food/${stall.id}/edit`],
    jobs: ['/jobs', '/jobs?q=zzz'],
    'jobs/new': ['/jobs/new'],
    'jobs/:id': [`/jobs/${theirJob.id}`, `/jobs/${job.id}`],
    'jobs/:id/edit': [`/jobs/${job.id}/edit`],
    'jobs/:id/applications': [`/jobs/${job.id}/applications`],
    'announcements/:id': [`/announcements/${announcement.id}`],
    privacy: ['/privacy'],
    terms: ['/terms'],
    'delete-account': ['/delete-account'],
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
    promotions: ['/promotions'],
    'promotions/new': ['/promotions/new'],
    ads: ['/ads', '/ads?q=zzz'],
    'ads/new': ['/ads/new'],
    offers: ['/offers'],
    'offers/new': ['/offers/new'],
    'offers/:id': [`/offers/${home.offers[0].id}`, `/offers/${offer.id}`],
    'offers/:id/edit': [`/offers/${offer.id}/edit`],
    notifications: ['/notifications'],
    explore: ['/explore'],
    search: ['/search?q=biryani', '/search?q=bike', '/search?q=zzz', '/search'],
    'submissions/:kind/:id': [`/submissions/listing/${listing.id}`, `/submissions/place/${place.id}`],
    activity: ['/activity', '/activity?tab=places', '/activity?tab=saved'],
    profile: ['/profile'],
    'profile/edit': ['/profile/edit'],
    'profile/security': ['/profile/security'],
    'profile/permissions': ['/profile/permissions'],
    'photo-credits': ['/photo-credits'],
    help: ['/help'],
    about: ['/about'],
    '*': ['/nope'],
    login: ['/login'],
    signup: ['/signup'],
    'forgot-password': ['/forgot-password'],
    'reset-password': ['/reset-password'],
  };
  return { site, made };
}

const MODULES = {
  community: 'post',
  marketplace: 'listing',
  bikes: null,
  cars: null,
  houses: null,
  restaurants: null,
  streetfood: null,
  hotels: null,
  services: null,
  businesses: 'place',
  events: 'event',
  offers: 'offer',
};

/** The admin's pages, opened as a Super Admin so that nothing on them is left out. */
async function adminRoutes(made) {
  cookie = undefined;
  await call('POST', '/auth/login', SAMPLE_SUPER_ADMIN);
  staffCookie = cookie;
  const announcement = await call('POST', '/admin/announcements', {
    title: 'Water supply on Sunday',
    body: 'No water from 6 AM to noon in Kothapet.',
    audience: { kind: 'locality', locality: 'Kothapet' },
  });
  const [person] = await call('GET', '/admin/users?q=lakshmi');
  const [reported] = await call('GET', '/admin/reports');
  return {
    index: ['/admin', '/admin?range=today'],
    analytics: ['/admin/analytics?range=90d'],
    users: ['/admin/users', '/admin/users?q=zzz'],
    'users/new': ['/admin/users/new'],
    'users/:id': [`/admin/users/${person.id}`],
    roles: ['/admin/roles'],
    'roles/new': ['/admin/roles/new'],
    'roles/:key': ['/admin/roles/moderator', '/admin/roles/super_admin'],
    ...Object.fromEntries(
      Object.entries(MODULES).map(([key, kind]) => {
        const id = made[kind];
        const item = `/admin/${key}/${id}`;
        return [key, [`/admin/${key}`, `/admin/${key}/new`, ...(id ? [item, `${item}/edit`] : [])]];
      }),
    ),
    rentals: ['/admin/rentals', '/admin/rentals?module=cars&status=rejected'],
    promotions: ['/admin/promotions', '/admin/promotions?tab=featured', '/admin/promotions?q=zzz'],
    'promotions/new': ['/admin/promotions/new'],
    approvals: ['/admin/approvals', '/admin/approvals?status=rejected'],
    reports: ['/admin/reports'],
    'reports/:kind/:id': [`/admin/reports/${reported.kind}/${reported.id}`],
    moderation: ['/admin/moderation'],
    notifications: ['/admin/notifications'],
    announcements: ['/admin/announcements'],
    'announcements/:id': [`/admin/announcements/${announcement.id}`],
    audit: ['/admin/audit'],
    settings: ['/admin/settings'],
    profile: ['/admin/profile'],
    search: ['/admin/search?q=biryani', '/admin/search'],
    dashboard: ['/admin/dashboard'],
    '*': ['/admin/nope'],
  };
}

/** Runs in the page: everything drawn that is not one of the design's own values. */
function measure(isMember, isAdmin) {
  const OPEN = /^\/(privacy|terms|delete-account)$/; // for everyone, with the headings of the pages inside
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
    'figure',
    'hero',
    'hero-name',
  ].map((n) => px(`--text-${n}`));
  const radii = [px('--radius-control'), px('--radius-card'), px('--radius-panel')];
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
      if (!/^"?(Plus Jakarta Sans|Space Mono)/.test(style.fontFamily) && !el.matches('.font-serif'))
        wrong(`font ${style.fontFamily}`, el);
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
      const size = !el.matches('h1')
        ? sizes[6]
        : isMember || OPEN.test(location.pathname)
          ? sizes[7]
          : sizes[9];
      if (Math.abs(parseFloat(style.fontSize) - Number(size)) > 0.1 || style.fontWeight !== '800')
        wrong(`heading ${style.fontSize}/${style.fontWeight}`, el);
    }
  }
  if (document.querySelectorAll('h1').length !== 1) found.add('not exactly one h1');
  const wantsHeader = ['/', '/search'].includes(location.pathname); // every other page starts with its own heading
  const hasHeader = Boolean(document.querySelector('input[aria-label="Search Tenali"]'));
  if (isMember && !isAdmin && hasHeader !== wantsHeader)
    found.add(wantsHeader ? 'no shared header' : 'the shared header on a page of its own');
  if (
    isMember &&
    !isAdmin &&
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
  const { site, made } = await routes();
  const memberCookie = cookie;
  const admin = part === 'site' ? {} : await adminRoutes(made);

  const MOVED = ['admin/*', 'review', 'reports', 'rentals/manage']; // the admin's own list, and three addresses that lead there
  for (const [file, pages] of [
    ['app/routes.jsx', site],
    ['features/admin/AdminApp.jsx', part === 'site' ? null : admin],
  ]) {
    const source = readFileSync(at(`../client/src/${file}`), 'utf8');
    for (const [, path] of source.matchAll(/path: '([^']+)'/g))
      if (pages && !pages[path] && !MOVED.includes(path)) {
        failed += 1;
        console.log(`FAIL ${path} is in ${file} but not checked here`);
      }
  }

  browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--disable-gpu'] });
  const queue = [...(part === 'admin' ? [] : Object.values(site).flat()), ...Object.values(admin).flat()];
  const order = [...queue];
  const open = ['/privacy', '/terms', '/delete-account']; // for everyone, so without the app's navigation
  const signedOut = ['/login', '/signup', '/forgot-password', '/reset-password', ...open];
  async function worker(n) {
    const [member, visitor, staff] = await Promise.all(
      [memberCookie, null, staffCookie].map(async (session, i) => {
        const context = await browser.createBrowserContext();
        const page = await context.newPage();
        await page.setExtraHTTPHeaders({ 'X-Forwarded-For': `10.0.1.${n * 3 + i}` });
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        const [name, value] = session?.split('=') ?? [];
        if (session) await page.setCookie({ name, value, url: SITE });
        return page;
      }),
    );
    for (let path = queue.shift(); path; path = queue.shift()) {
      const isMember = !signedOut.includes(path);
      const isAdmin = path.startsWith('/admin');
      const page = isAdmin ? staff : isMember ? member : visitor;
      await page.goto(SITE + path, { waitUntil: 'networkidle0' });
      // Fields and buttons that only show once a panel is opened count too.
      await page.$$eval('main details', (all) => all.forEach((d) => (d.open = true)));
      const problems = new Map();
      for (const width of isAdmin ? ADMIN_WIDTHS : WIDTHS) {
        await page.setViewport({ width, height: 844 });
        for (const problem of await page.evaluate(measure, isMember, isAdmin))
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
