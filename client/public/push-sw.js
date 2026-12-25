/**
 * Shows push messages while Mana Tenali is not on the screen. It works without the Firebase library, whose files the
 * security rules would refuse here: Firebase delivers what the server sent as plain data (server/src/modules/
 * notifications/broadcaster.js). It does nothing else: no pages are kept for use offline.
 */
const APP = self.location.origin;

/** Tells the server what really happened, which Firebase cannot say. If it does not get through, nobody is worse off. */
const report = ({ type, targetId }, what) =>
  fetch('/api/v1/notifications/push-report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, targetId, what }),
  }).catch(() => {});

const openPages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function show(news) {
  const pages = await openPages();
  const seen = pages.filter((page) => page.visibilityState === 'visible');
  if (seen.length) {
    seen.forEach((page) => page.postMessage({ mana: 'news' })); // the app shows it itself
    return;
  }
  await self.registration.showNotification(news.title, {
    body: news.body,
    icon: '/icon-192.png',
    tag: `${news.type}:${news.targetId}`, // later news about the same thing takes its place
    renotify: true,
    requireInteraction: news.priority === 'urgent',
    data: news,
  });
  await report(news, 'shown');
}

self.addEventListener('push', (event) => {
  let news;
  try {
    news = event.data.json().data;
  } catch {
    return;
  }
  if (news?.title) event.waitUntil(show(news));
});

async function open(news) {
  // Only ever a page of this site.
  const { href } = new URL(news.url?.startsWith('/') ? news.url : '/notifications', APP);
  const url = href.startsWith(`${APP}/`) ? href : `${APP}/notifications`;
  const [page] = await openPages();
  if (page) {
    page.postMessage({ mana: 'open', path: url.slice(APP.length) });
    await page.focus().catch(() => {});
  } else await self.clients.openWindow(url);
  await report(news, 'opened');
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(open(event.notification.data ?? {}));
});
