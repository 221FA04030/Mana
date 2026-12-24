/**
 * Light, dark, or whatever the device uses. The colours of both are tokens in styles/index.css; `data-theme` on <html>
 * says which are in use. public/theme.js sets it first, before the page is drawn, with the same rule as here.
 */
const STORE = 'mana.theme';
export const THEMES = ['light', 'dark', 'system'];

const listeners = new Set();
const device = window.matchMedia?.('(prefers-color-scheme: dark)');

function saved() {
  try {
    const theme = localStorage.getItem(STORE);
    return THEMES.includes(theme) ? theme : 'system';
  } catch {
    return 'system';
  }
}
let chosen = saved();

export const getTheme = () => chosen;
export const subscribeToTheme = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function show() {
  const root = document.documentElement;
  const isDark = chosen === 'dark' || (chosen === 'system' && Boolean(device?.matches));
  root.dataset.theme = isDark ? 'dark' : 'light';
  // The browser's own bar takes the colour at the top of the page.
  const top = getComputedStyle(root).getPropertyValue('--color-mint-top').trim();
  if (top) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', top);
}

export function setTheme(theme) {
  chosen = theme;
  try {
    localStorage.setItem(STORE, theme);
  } catch {
    // Storage is switched off in this browser: the choice lasts until the page closes.
  }
  show();
  listeners.forEach((listener) => listener());
}

/** Shows the saved choice and keeps up with the device, and with a change made in another tab. */
export function startTheme() {
  show();
  device?.addEventListener('change', show);
  window.addEventListener('storage', ({ key }) => {
    if (key !== STORE && key !== null) return;
    chosen = saved();
    show();
    listeners.forEach((listener) => listener());
  });
}
