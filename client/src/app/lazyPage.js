import { lazy } from 'react';

const RELOADED = 'mana-reloaded-at';
const A_MINUTE = 60_000;

/**
 * A page's file is gone when a newer Mana Tenali went live while this one was open: start afresh, once, to get the
 * new one. Anything else, like a lost connection, is an error as usual.
 */
function startAfresh(error) {
  const last = Number(sessionStorage.getItem(RELOADED));
  if (!navigator.onLine || Date.now() - last < A_MINUTE) throw error;
  sessionStorage.setItem(RELOADED, String(Date.now()));
  window.location.reload();
  return new Promise(() => {}); // nothing more to show: the page is on its way out
}

/** A page kept out of the first download. `preload` fetches its file early, so that opening it needs no wait. */
export function lazyPage(load, name) {
  let ready;
  const get = async () => {
    const file = await load();
    ready = { default: file[name] };
    return ready;
  };
  // A file already here is handed over on the spot: a promise would make React draw the page twice.
  const Page = lazy(() => (ready ? { then: (done) => done(ready) } : get().catch(startAfresh)));
  Page.preload = () => get().catch(() => {}); // only a head start: opening the page says what is wrong
  return Page;
}
