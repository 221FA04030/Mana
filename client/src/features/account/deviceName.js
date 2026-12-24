import { t } from '../../i18n/t.js';

/** First match wins: Edge and Samsung's browser also call themselves Chrome, and Chrome calls itself Safari. */
const BROWSERS = [
  ['Edge', /\bEdgA?\//],
  ['Samsung Internet', /SamsungBrowser/],
  ['Opera', /\bOPR\//],
  ['Firefox', /Firefox|FxiOS/],
  ['Chrome', /Chrome|CriOS/],
  ['Safari', /Safari/],
];
const SYSTEMS = [
  ['Android', /Android/],
  ['iPhone', /iPhone/],
  ['iPad', /iPad/],
  ['Windows', /Windows/],
  ['Mac', /Macintosh/],
  ['Linux', /Linux/],
];
const nameIn = (list, text) => list.find(([, pattern]) => pattern.test(text))?.[0];

/** "Chrome on Android", from what the browser said about itself at sign-in. Anything unusual is shown as it came. */
export function deviceName(userAgent) {
  if (!userAgent) return t('account.unknownDevice');
  const [browser, system] = [nameIn(BROWSERS, userAgent), nameIn(SYSTEMS, userAgent)];
  return browser && system
    ? t('account.browserOnSystem', { browser, system })
    : browser || system || userAgent;
}
