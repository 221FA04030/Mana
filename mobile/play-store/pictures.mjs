/**
 * The pictures for Google Play, made in this folder: `node mobile/play-store/pictures.mjs`.
 * The screenshots show the demo content (made-up people, public domain photos) on a throwaway in-memory database,
 * so nobody's real posts are in the store. Needs server/.env for the photo service's name. CHROME_PATH overrides the browser.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';

const here = fileURLToPath(new URL('.', import.meta.url));
const client = fileURLToPath(new URL('../../client/', import.meta.url));
const server = fileURLToPath(new URL('../../server/', import.meta.url));
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 5290;
const API_PORT = 4290;
const URL_ = `http://localhost:${PORT}`;

/** 1080 x 1920: the 9:16 that Google Play asks for. */
const PHONE = { width: 432, height: 768, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true };
const SCREENS = [
  ['1-home', '/'],
  ['2-community', '/community'],
  ['3-buy-and-sell', '/marketplace'],
  ['4-rentals', '/rentals'],
  ['5-houses', '/houses'],
  ['6-street-food', '/street-food'],
  ['7-restaurants', '/restaurants'],
  ['8-events', '/events'],
];

const pause = (ms) => new Promise((done) => setTimeout(done, ms));

async function screenshots(browser) {
  const page = await browser.newPage();
  await page.setViewport(PHONE);
  // As in the app: no voice search.
  await page.evaluateOnNewDocument(() => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
  await page.goto(`${URL_}/login`, { waitUntil: 'networkidle0' });
  const status = await page.evaluate(async () => {
    const answer = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'user@sample.invalid', password: 'preview only' }),
    });
    return answer.status;
  });
  if (status !== 200) throw new Error(`could not sign in: ${status}`);
  for (const [name, path] of SCREENS) {
    await page.goto(URL_ + path, { waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
    await pause(800); // the cards have risen
    const broken = await page.$$eval('main img', (all) =>
      all.filter((img) => img.complete && !img.naturalWidth).map((img) => img.src),
    );
    if (broken.length) console.log(`${name}: ${broken.length} photos missing, such as ${broken[0]}`);
    await page.screenshot({ path: `${here}screenshots/${name}.png` });
    console.log(name);
  }
}

const data = (file, type) => `data:${type};base64,${readFileSync(client + file).toString('base64')}`;

/** 1024 x 500, the banner at the top of the store page. */
async function featureGraphic(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1024, height: 500 });
  await page.goto(`${URL_}/login`, { waitUntil: 'networkidle0' }); // for the typeface
  await page.evaluate(
    (photo, icon) => {
      document.body.innerHTML = `
        <div style="position:fixed;inset:0;overflow:hidden;font-family:inherit;color:#fff;background:#0b5d2a">
          <img src="${photo}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">
          <div style="position:absolute;inset:0;background:linear-gradient(90deg,#064420 0%,#064420ee 42%,#06442000 78%)"></div>
          <div style="position:absolute;left:72px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;gap:18px">
            <img src="${icon}" alt="" style="width:104px;height:104px;border-radius:24px">
            <div style="font-size:72px;font-weight:800;line-height:1;letter-spacing:-1px">ManaTenali</div>
            <div style="font-size:28px;font-weight:600;line-height:1.35">All of Tenali in one app</div>
          </div>
        </div>`;
    },
    data('public/images/home/tenali-hero.jpg', 'image/jpeg'),
    data('public/icon-512.png', 'image/png'),
  );
  await page.evaluate(() => document.fonts.ready);
  await pause(500);
  await page.screenshot({ path: `${here}feature-graphic.png` });
  console.log('feature-graphic');
}

const api = spawn(process.execPath, ['--env-file=.env', `${here}server.mjs`], {
  cwd: server,
  env: { ...process.env, PORT: String(API_PORT), APP_ORIGIN: URL_ },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let vite;
let browser;
try {
  process.env.API_URL = `http://localhost:${API_PORT}`;
  const ready = new Promise((resolve, reject) => {
    api.stdout.on('data', (text) => String(text).includes('Mana Tenali API') && resolve());
    api.on('exit', (code) => reject(new Error(`the API stopped with code ${code}`)));
  });
  vite = await createServer({
    root: client,
    configFile: `${client}vite.config.js`,
    server: { port: PORT },
    logLevel: 'error',
  });
  await Promise.all([ready, vite.listen()]);
  browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
  await screenshots(browser);
  await featureGraphic(browser);
} finally {
  await browser?.close();
  await vite?.close();
  api.removeAllListeners('exit');
  api.kill();
}
