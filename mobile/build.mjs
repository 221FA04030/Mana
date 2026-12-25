/** Builds the APK (`npm run apk`, `npm run apk:release`) or the bundle for Google Play (`npm run aab`). Finds Java 21 and the Android SDK by itself. */
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TASKS = {
  debug: { task: 'assembleDebug', folder: 'apk/debug', ending: '.apk' },
  release: { task: 'assembleRelease', folder: 'apk/release', ending: '.apk' },
  aab: { task: 'bundleRelease', folder: 'bundle/release', ending: '.aab' },
};
const kind = Object.hasOwn(TASKS, process.argv[2]) ? process.argv[2] : 'debug';
const { task, folder: made, ending } = TASKS[kind];
const here = fileURLToPath(new URL('.', import.meta.url));
const android = join(here, '../android');

const isJava21 = (home) =>
  existsSync(join(home, 'release')) && /JAVA_VERSION="21\b/.test(readFileSync(join(home, 'release'), 'utf8'));

function findJava() {
  const jdks = join(homedir(), '.jdks');
  const installed = existsSync(jdks) ? readdirSync(jdks).map((name) => join(jdks, name)) : [];
  const java = [process.env.JAVA_HOME, ...installed].find((home) => home && isJava21(home));
  if (!java) throw new Error('Java 21 not found. Install it and set JAVA_HOME to its folder.');
  return java;
}

function findSdk() {
  const { ANDROID_HOME, LOCALAPPDATA } = process.env;
  const usual = [
    LOCALAPPDATA && join(LOCALAPPDATA, 'Android/Sdk'),
    join(homedir(), 'Android/Sdk'),
    join(homedir(), 'Library/Android/sdk'),
  ];
  const sdk = [ANDROID_HOME, ...usual].find((path) => path && existsSync(path));
  if (!sdk) throw new Error('Android SDK not found. Install Android Studio, or set ANDROID_HOME.');
  return sdk;
}

const env = { ...process.env, JAVA_HOME: findJava(), ANDROID_HOME: findSdk() };
if (env.MANA_APP_URL && kind !== 'debug')
  throw new Error('A release always opens the live website: unset MANA_APP_URL.');
if (env.MANA_APP_URL) console.log(`TEST BUILD: opens ${env.MANA_APP_URL}, not the live website`);
execFileSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android'], {
  cwd: here,
  env,
  stdio: 'inherit',
});
const gradle = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
execSync(`${gradle} ${task}`, {
  cwd: android,
  env,
  stdio: 'inherit',
});

const folder = join(android, 'app/build/outputs', made);
for (const name of readdirSync(folder).filter((file) => file.endsWith(ending)))
  console.log(`${join(folder, name)}  ${(statSync(join(folder, name)).size / 1024 / 1024).toFixed(1)} MB`);
if (kind !== 'debug' && !existsSync(join(android, 'keystore.properties')))
  console.log(
    'NOT SIGNED: android/keystore.properties is missing, so neither phones nor Google Play take this file.',
  );
