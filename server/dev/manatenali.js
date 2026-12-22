/**
 * `npm run manatenali`: the whole site with a made-up town in it. Fills the demo database, starts the API on
 * it, waits until it answers, then starts the website and opens it. Ctrl+C stops everything.
 * Set NO_OPEN=1 to leave the browser alone. See README.
 */
import { spawn } from 'node:child_process';
import { createServer as createSocket } from 'node:net';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { LOGINS } from './demo/content/people.js';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const READY_WITHIN_MS = 60_000;

if (process.env.NODE_ENV === 'production') {
  console.error('This is a demo with made-up content. It does not run in production.');
  process.exit(1);
}

const canListen = (port, host) =>
  new Promise((resolve) => {
    const socket = createSocket()
      .once('error', (err) => resolve(err.code === 'EADDRNOTAVAIL')) // no such address here: nothing to clash with
      .once('listening', () => socket.close(() => resolve(true)))
      .listen({ port, host });
  });
/** Asks each address in turn: Windows lets a port taken on "localhost" alone be opened again on all of them. */
async function isFree(port) {
  for (const host of ['127.0.0.1', '::1', '::']) if (!(await canListen(port, host))) return false;
  return true;
}
/** The usual port, or the next free one, so it also runs beside `npm run dev`. */
async function freePort(port) {
  for (let next = port; next < port + 50; next += 1) if (await isFree(next)) return next;
  throw new Error(`No free port from ${port} on.`);
}

let api;
let site;
async function stop(code) {
  await site?.close();
  api?.kill();
  process.exit(code);
}

const env = { ...process.env, NODE_ENV: 'development' };
const run = (script, more) =>
  spawn(process.execPath, ['--env-file-if-exists=.env', script], {
    cwd: at('../'),
    env: { ...env, ...more },
    stdio: 'inherit',
  });
const ended = (child) => new Promise((resolve) => child.once('exit', (code) => resolve(code ?? 1)));

async function untilReady(url, isStopped) {
  const deadline = Date.now() + READY_WITHIN_MS;
  while (Date.now() < deadline && !isStopped()) {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) }).catch(() => null);
    if (response?.ok) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('The API did not start. Its message is above.');
}

try {
  console.log('1/3  Filling the demo database');
  if (await ended(run('dev/seedDemo.js')))
    throw new Error('The demo data was not added. The reason is above.');

  console.log('2/3  Starting the API');
  const apiPort = await freePort(4100);
  const sitePort = await freePort(5180);
  const address = `http://localhost:${sitePort}`;
  const apiAddress = `http://localhost:${apiPort}`;
  api = run('dev/demoServer.js', { PORT: String(apiPort), APP_ORIGIN: address });
  let hasStopped = false;
  ended(api).then((code) => {
    hasStopped = true;
    if (site) stop(code);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => stop(0));
  await untilReady(`${apiAddress}/api/v1/health`, () => hasStopped);

  console.log('3/3  Starting the website');
  process.env.API_URL = apiAddress; // read by client/vite.config.js
  const root = at('../../client/');
  site = await createServer({
    root,
    configFile: `${root}vite.config.js`,
    server: { port: sitePort, strictPort: true, open: !process.env.NO_OPEN },
  });
  await site.listen();
  console.log(`\nMana Tenali is ready: ${address}`);
  console.log(`Sign in as ${LOGINS.user} (or ${LOGINS.owner}, ${LOGINS.admin}).`);
  console.log('The password is DEMO_PASSWORD in server/.env. Press Ctrl+C to stop.\n');
} catch (err) {
  console.error(`\n${err.message}`);
  await stop(1);
}
