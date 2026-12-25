/** Checks a build that opens the live website, without creating anything there. How to run it: ../README.md. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = 'com.manatenali.selfchi';
const ADB =
  process.env.ADB ??
  join(process.env.ANDROID_HOME ?? join(homedir(), 'AppData/Local/Android/Sdk'), 'platform-tools/adb');
const OUT = fileURLToPath(new URL('./output/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const shell = (command) => execFileSync(ADB, ['shell', command], { encoding: 'utf8' }).trim();
const shot = (name) =>
  writeFileSync(`${OUT}${name}.png`, execFileSync(ADB, ['exec-out', 'screencap', '-p'], { maxBuffer: 1e8 }));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${detail}`);
};

async function page() {
  const pid = shell(`pidof ${APP}`);
  execFileSync(ADB, ['forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`]);
  const [target] = await (await fetch('http://localhost:9333/json')).json();
  return target;
}
async function run(expression) {
  const socket = new WebSocket((await page()).webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  const reply = new Promise((resolve) => (socket.onmessage = ({ data }) => resolve(JSON.parse(data))));
  const params = { expression, awaitPromise: true, returnByValue: true };
  socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params }));
  const { result } = await reply;
  socket.close();
  return result.result.value;
}
async function until(test, ms = 40_000) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(500)) {
    const found = await test().catch(() => null);
    if (found) return found;
  }
  return null;
}

try {
  shell(`am force-stop ${APP}`);
  shell(`am start -n ${APP}/.MainActivity`);
  for (const n of [1, 2, 3]) shot(`live-start-${n}`);
  const url = await until(async () => (await run(`!!document.querySelector('h1')`)) && (await page()).url);
  check('the live website opens', url?.startsWith('https://mana-self-chi.vercel.app/'), url);
  shot('live-login');
  const health = await run(`fetch('/api/v1/health').then(async (r) => r.status + ' ' + (await r.text()))`);
  check('the live API answers', health.startsWith('200'), health);
  const login = await run(
    `fetch('/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'nobody@example.invalid', password: 'not-a-password' }) }).then(async (r) => r.status + ' ' + (await r.text()))`,
  );
  check('the live API accepts sign-in requests from the app', /^40[01] /.test(login), login);

  shell('cmd connectivity airplane-mode enable');
  const isCut = await until(async () =>
    /unknown|100% packet loss|unreachable/i.test(shell('ping -c 1 -W 2 vercel.app 2>&1 || true')),
  );
  check('the phone is really offline', isCut, String(isCut));
  shell(`am force-stop ${APP}`);
  shell(`am start -n ${APP}/.MainActivity`);
  const shown = await until(async () => {
    if (/reach/.test(await run('document.body.innerText'))) return 'the "no connection" page';
    // Android may open the site from its cache; the site then explains each request that fails.
    return (await run(`!!document.querySelector('h1')`)) && 'the website, from the cache';
  });
  shot('live-offline');
  check('airplane mode leaves no blank page', shown, String(shown));
  shell('cmd connectivity airplane-mode disable');
  await wait(12_000);
  await run(`(document.getElementById('again') ?? { click: () => location.reload() }).click()`);
  const again = await until(async () => {
    const now = await page();
    return now.url.startsWith('https://mana-self-chi.vercel.app/') && now.url;
  });
  check('the live website is back afterwards', again, String(again));
  const crashes = shell(`logcat -d -s AndroidRuntime:E | grep 'Process: ${APP}' || true`);
  check('no crash', !crashes, crashes || 'none');
} catch (err) {
  failed += 1;
  console.log(`FAIL stopped early: ${err.stack}`);
} finally {
  shell('cmd connectivity airplane-mode disable');
}
process.exit(failed ? 1 : 0);
