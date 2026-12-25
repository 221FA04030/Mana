/**
 * Drives the installed app on a phone or emulator, against the sample server. How to run it: ../README.md.
 * Never run it on a build that opens the live website: it creates an account, a listing and a post.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = 'com.manatenali.selfchi';
const SITE = 'http://localhost:4195';
const ADB =
  process.env.ADB ??
  join(process.env.ANDROID_HOME ?? join(homedir(), 'AppData/Local/Android/Sdk'), 'platform-tools/adb');
const OUT = fileURLToPath(new URL('./output/', import.meta.url));
mkdirSync(OUT, { recursive: true });

const adb = (...args) => execFileSync(ADB, args, { encoding: 'utf8', maxBuffer: 1e8 }).trim();
const shell = (command) => adb('shell', command);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const shot = (name) =>
  writeFileSync(`${OUT}${name}.png`, execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 }));

let failed = 0;
function check(name, ok, detail = '') {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `: ${detail}`}`);
}
async function until(test, ms = 15_000) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(250)) {
    const found = await Promise.resolve(test()).catch(() => null);
    if (found) return found;
  }
  return null;
}
const front = () =>
  /(?:mCurrentFocus|mFocusedApp)=.*? (\S+)\//.exec(
    shell('dumpsys window | grep -E "mCurrentFocus|mFocusedApp"'),
  )?.[1] ?? '';

/** Runs script in the app's page, through the WebView's debugging port (debug builds only). */
let socket;
async function attach() {
  const pid = await until(() => shell(`pidof ${APP}`));
  adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const page = await until(async () =>
    (await (await fetch('http://localhost:9333/json')).json()).find((t) => t.type === 'page'),
  );
  socket?.close();
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => ((socket.onopen = resolve), (socket.onerror = reject)));
}
let calls = 0;
/** While the app starts, the debugging port can lose an answer. A page that is stuck does not answer a new connection either. */
async function run(expression) {
  const ask = () =>
    send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  try {
    return await ask();
  } catch (err) {
    if (err.message !== 'the page did not answer') throw err;
    console.log(`note no answer, connecting again: ${expression.slice(0, 60)}`);
    await attach();
    return ask();
  }
}
function send(method, params) {
  const id = (calls += 1);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('the page did not answer')), 8000);
    const listen = ({ data }) => {
      const reply = JSON.parse(data);
      if (reply.id !== id) return;
      clearTimeout(timer);
      socket.removeEventListener('message', listen);
      const { result, exceptionDetails } = reply.result ?? {};
      if (exceptionDetails)
        reject(new Error(exceptionDetails.exception?.description ?? exceptionDetails.text));
      else resolve(result?.value);
    };
    socket.addEventListener('message', listen);
    socket.send(JSON.stringify({ id, method, params }));
  });
}
const FIND = `(text) => [...document.querySelectorAll('a, button, summary')].find((e) => e.offsetParent !== null && (e.innerText.trim() === text || e.getAttribute('aria-label') === text))`;
const path = () => run('location.pathname');
const see = (text) => until(() => run(`document.body.innerText.includes(${JSON.stringify(text)})`));

/** A real finger tap on the middle of an element. */
async function touch(finder) {
  await until(() => run(`!!(${finder})`));
  await run(`(${finder}).scrollIntoView({ block: 'center', behavior: 'instant' })`);
  await wait(250);
  const at = await run(
    `(() => { const r = (${finder}).getBoundingClientRect(); return [(r.left + r.width / 2) * devicePixelRatio, (r.top + r.height / 2) * devicePixelRatio]; })()`,
  );
  shell(`input tap ${Math.round(at[0])} ${Math.round(at[1] + statusBar)}`);
  await wait(400);
}
const tap = (text) => touch(`(${FIND})(${JSON.stringify(text)})`);
async function fill(name, value) {
  await touch(`document.querySelector('[name="${name}"]')`);
  shell(`input text '${value.replaceAll(' ', '%s')}'`);
  await wait(300);
}
const back = async () => (shell('input keyevent 4'), await wait(900));
const go = async (to) => (
  await run(
    `(history.pushState({}, '', ${JSON.stringify(to)}), dispatchEvent(new PopStateEvent('popstate', { state: {} })))`,
  ).catch(() => {}),
  await wait(600)
);
const open = () => shell(`am start -W -n ${APP}/.MainActivity`);
const isOverflowing = () => run('document.documentElement.scrollWidth > innerWidth');
const hasKeyboard = () => /mInputShown=true/.test(shell('dumpsys input_method | grep mInputShown'));
const statusBar = Number(
  /statusBars.*?frame=\[0,0\]\[\d+,(\d+)\]/.exec(shell('dumpsys window | grep -i "type=statusBars"'))?.[1] ??
    0,
);

adb('reverse', 'tcp:4195', 'tcp:4195');
shell(`pm clear ${APP}`);
shell('logcat -c');
try {
  open();
  await attach();
  check(
    'opens on the sign-in page',
    (await see('Welcome Back')) && (await path()) === '/login',
    await path(),
  );
  shot('01-login');
  check('is the test server', (await run('location.origin')) === SITE);
  check('the page starts below the status bar', statusBar > 0, String(statusBar));

  // Keyboard
  await touch(`document.querySelector('[name="password"]')`);
  check('touching a field opens the keyboard', await until(hasKeyboard));
  await wait(2500);
  shot('02-keyboard');
  const field = await run(
    `(() => { const r = document.activeElement.getBoundingClientRect(); return { name: document.activeElement.name, bottom: r.bottom, height: innerHeight, full: screen.height }; })()`,
  );
  check(
    'the keyboard leaves the field in view',
    field.name === 'password' && field.bottom <= field.height && field.height < field.full * 0.75,
    JSON.stringify(field),
  );
  await back();
  check('Back closes the keyboard first', !hasKeyboard() && (await path()) === '/login');

  // Accounts
  await fill('email', 'nobody@sample.invalid');
  await fill('password', 'wrong-password');
  await back();
  await tap('Sign In');
  check(
    'a wrong password is explained',
    await until(() => run(`!!document.querySelector('[role="alert"]')?.innerText`)),
  );
  await tap('Create a New Account');
  check('opens registration', await until(async () => (await path()) === '/signup'));
  const email = `app${Date.now()}@sample.invalid`;
  await fill('name', 'Ravi Teja');
  await fill('email', email);
  await fill('password', 'sample-pass-1');
  await fill('confirm', 'sample-pass-1');
  await back();
  await touch(`document.querySelector('[name="gender"]').closest('label')`);
  await touch(`document.querySelector('[name="terms"]')`);
  await tap('Register Now');
  check('registration signs in and opens Home', await see('Quick Services'));
  await wait(1200);
  shot('03-home');

  // The session outlives the app
  // Hidden first, as when someone swipes it away: that is when the app saves its cookies.
  const isPaused = () =>
    !/ResumedActivity.*selfchi/.test(shell('dumpsys activity activities | grep ResumedActivity'));
  let kept = 0;
  for (let n = 0; n < 5; n += 1) {
    shell('input keyevent 3');
    await until(isPaused);
    await wait(500);
    shell(`am force-stop ${APP}`);
    open();
    await attach();
    if ((await see('Quick Services')) && (await path()) === '/') kept += 1;
    else break;
  }
  check('still signed in after the app was closed, five times', kept === 5, String(kept));

  // Every page, at this phone's size
  const ids = await run(
    `fetch('/api/v1/home').then((r) => r.json()).then(({ data: d }) => ({ listing: d.marketplace[0].id, place: d.food[0].id, placeBase: d.food[0].type === 'street-food' ? 'street-food' : 'places', event: d.events[0].id, offer: d.offers[0].id, post: d.community[0].id, person: d.community[0].author.id }))`,
  );
  const pages = [
    '/',
    '/community',
    '/community/new',
    `/posts/${ids.post}`,
    `/people/${ids.person}`,
    '/marketplace',
    '/bikes',
    '/cars',
    '/houses',
    '/listings/new',
    '/listings/new?type=product',
    `/listings/${ids.listing}`,
    '/street-food',
    '/street-food/new',
    '/jobs',
    '/jobs/new',
    '/privacy',
    '/terms',
    '/delete-account',
    '/profile/security',
    '/restaurants',
    '/hotels',
    '/services',
    '/businesses',
    '/places/new',
    `/${ids.placeBase}/${ids.place}`,
    '/events',
    '/events/new',
    `/events/${ids.event}`,
    '/offers',
    '/offers/new',
    `/offers/${ids.offer}`,
    '/explore',
    '/search?q=bike',
    '/notifications',
    '/activity',
    '/profile',
    '/nope',
  ];
  const bad = [];
  for (const to of pages) {
    await go(to);
    const isLoaded = await until(() =>
      run(
        `!!document.querySelector('main') && !document.querySelector('main [aria-label="Loading"]') && document.querySelector('main').innerText.length > 20`,
      ),
    );
    const text = await run(`document.querySelector('main').innerText`);
    if (!isLoaded || /Something went wrong|didn't load|Could not reach/.test(text) || (await isOverflowing()))
      bad.push(to);
  }
  check(`${pages.length} pages load and none scrolls sideways`, !bad.length, bad.join(' '));

  // Back
  await go('/');
  await see('Quick Services');
  await touch(`document.querySelector('main a[href="/explore"]')`);
  await until(async () => (await path()) === '/explore');
  await touch(`document.querySelector('main a[href="/marketplace"]')`);
  await until(async () => (await path()) === '/marketplace');
  await touch(`document.querySelector('main a[href^="/listings/"]:not([href*="new"])')`);
  check(
    'opens a listing by touch',
    await until(async () => /^\/listings\/\w{24}/.test(await path())),
    await path(),
  );
  shot('04-listing');
  await back();
  const first = await path();
  await back();
  check(
    'Back returns page by page',
    first === '/marketplace' && (await path()) === '/explore',
    `${first} ${await path()}`,
  );

  // Leaving the app
  await go(`/${ids.placeBase}/${ids.place}`);
  await tap(ids.placeBase === 'street-food' ? 'Get Directions' : 'Directions');
  check('Directions opens outside the app', await until(() => front() && front() !== APP), front());
  shot('05-directions');
  shell(`am start -n ${APP}/.MainActivity`);
  await until(() => front() === APP);
  check(
    'the app is still on its page afterwards',
    (await path()) === `/${ids.placeBase}/${ids.place}`,
    await path(),
  );
  await tap('Share');
  check(
    "Share opens the phone's share sheet",
    await until(() =>
      /ChooserActivity|ResolverActivity|intentresolver/i.test(shell('dumpsys window | grep mCurrentFocus')),
    ),
    shell('dumpsys window | grep mCurrentFocus'),
  );
  shot('06-share');
  await back();
  await until(() => front() === APP);
  check(
    'closing the share sheet is not an error',
    !(await run(`document.body.innerText.includes('Copy this link')`)),
  );
  await go('/services');
  await tap(await until(() => run(`document.querySelector('a[href^="tel:"]')?.getAttribute('aria-label')`)));
  check('Call opens the dialler', await until(() => /dialer/i.test(front())), front());
  shell(`am start -n ${APP}/.MainActivity`);
  await until(() => front() === APP);

  // Writing something
  await go('/community/new');
  await fill('text', 'Posted from the Android app');
  await back();
  await tap('Post');
  check(
    'publishing a post works',
    (await until(async () => /^\/posts\/\w{24}/.test(await path()))) &&
      (await see('Posted from the Android app')),
    await path(),
  );

  // The photo chooser, with the same kind of field the website uses when uploads are on
  await run(
    `(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.id = 'probe'; i.hidden = true; document.body.append(i); const b = document.createElement('button'); b.id = 'open-probe'; b.style.cssText = 'position:fixed;top:45%;left:30%;z-index:99;height:60px'; b.textContent = 'Choose'; b.onclick = () => i.click(); document.body.append(b); })()`,
  );
  await touch(`document.getElementById('open-probe')`);
  check(
    "choosing a photo opens the phone's own chooser",
    await until(() => /documentsui|photopicker|providers.media/i.test(front())),
    front(),
  );
  shot('07-photos');
  await back();
  await until(() => front() === APP);

  // No connection
  adb('reverse', '--remove', 'tcp:4195');
  await wait(6500); // the connection that is already open closes after five idle seconds
  await go('/houses?q=never-loaded');
  check(
    'losing the connection is explained in the page',
    await until(
      () => run(`/Could not reach|didn't load/.test(document.querySelector('main').innerText)`),
      30_000,
    ),
  );
  shot('08-lost');
  shell(`am force-stop ${APP}`);
  open();
  await attach();
  check('starting without a connection is explained', await see("Can't reach ManaTenali"));
  shot('09-offline');
  await wait(6000); // the page tries once by itself; after that it waits for a tap
  adb('reverse', 'tcp:4195', 'tcp:4195');
  await tap('Try again');
  await attach();
  check('"Try again" opens the app', await see('Quick Services'));
  await back();
  await until(() => front() !== APP);
  check('Back on Home leaves the app', front() !== APP, front());

  // Signing out
  open();
  await attach();
  await go('/profile');
  await tap('Sign Out');
  await tap('Yes, sign out');
  check(
    'signing out returns to the sign-in page',
    await until(async () => (await path()) === '/login'),
    await path(),
  );

  const crashes = shell('logcat -d -s AndroidRuntime:E')
    .split('\n')
    .filter((line) => line.includes(APP) || line.includes('FATAL'));
  check('no crash', !crashes.length, crashes[0]);
  const asked = shell(`dumpsys package ${APP} | grep -E "android.permission.[A-Z_]+: granted" || true`);
  console.log(`permissions: ${asked.replace(/\s+/g, ' ') || 'none'}`);
} catch (err) {
  failed += 1;
  shot('stopped');
  console.log(`FAIL stopped early: ${err.stack}`);
}
socket?.close();
console.log(failed ? `${failed} to fix` : 'All passed');
process.exit(failed ? 1 : 0);
