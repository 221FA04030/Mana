// Runs before the page is drawn, so that nobody in dark mode sees a white flash. The rest is src/lib/theme.js.
(function () {
  let chosen = null;
  try {
    chosen = localStorage.getItem('mana.theme');
  } catch {
    // Storage is switched off in this browser: follow the device.
  }
  const isDark =
    chosen === 'dark' || (chosen !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
})();
