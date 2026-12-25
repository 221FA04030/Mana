import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The app shows the live website, so it always has the site's latest version and its sign-in cookies.
 * MANA_APP_URL points a test build at another server: see README.md. Never set it for a build you share.
 */
const url = process.env.MANA_APP_URL ?? 'https://mana-self-chi.vercel.app';

const config: CapacitorConfig = {
  appId: 'com.manatenali.selfchi',
  appName: 'Mana Self-CHI',
  webDir: 'www',
  // Capacitor would write device tokens to the phone's log. What matters is there under "ManaPush".
  loggingBehavior: 'none',
  server: {
    url,
    cleartext: url.startsWith('http://'),
    errorPath: 'offline.html',
  },
  android: {
    path: '../android',
    backgroundColor: '#FFFDF5',
    // The website uses AbortSignal.any and CSS from this version on. Older phones are asked to update.
    minWebViewVersion: 116,
  },
  // MainActivity keeps the page clear of the system bars and the keyboard. LIGHT: dark icons, for the bottom bar;
  // MainActivity turns the ones on the green status bar white.
  plugins: {
    SystemBars: { insetsHandling: 'disable', style: 'LIGHT' },
    // Android shows nothing by itself while the app is on the screen, so the plugin does.
    PushNotifications: { presentationOptions: ['alert', 'sound'] },
  },
};

export default config;
