import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { clearToasts, dismissToast, useToasts } from '../lib/toast.js';
import { Icon } from './Icon.jsx';
import { Tick } from './Tick.jsx';
import { t } from '../i18n/t.js';

const TONES = {
  success: { stays: 4500 }, // with the drawn tick
  info: { icon: 'info', mark: 'bg-tile-green text-brand-green', stays: 4500 },
  warning: { icon: 'warning', mark: 'bg-tile-amber text-warning', stays: 6000 },
  pending: { icon: 'hourglass_top', mark: 'bg-tile-amber text-warning', stays: 6000 },
  error: { icon: 'error', mark: 'bg-coral-flash text-coral-red', stays: 6000 },
};
const LEAVING_MS = 200; // as long as --animate-toast-out

function Toast({ id, tone, text, about }) {
  const { icon, mark, stays } = TONES[tone];
  const [isLeaving, setLeaving] = useState(false);
  useEffect(() => {
    const timer = isLeaving
      ? setTimeout(() => dismissToast(id), LEAVING_MS)
      : setTimeout(() => setLeaving(true), stays);
    return () => clearTimeout(timer);
  }, [id, isLeaving, stays]);
  return (
    <li
      className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-panel border border-border bg-surface py-3 pr-2 pl-3.5 shadow-float ${isLeaving ? 'motion-safe:animate-toast-out' : 'motion-safe:animate-toast-in'}`}
    >
      {icon ? (
        <span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${mark}`}>
          <Icon name={icon} size={22} />
        </span>
      ) : (
        <Tick size="sm" />
      )}
      <div className="min-w-0 flex-1 break-words">
        <p className="text-reading leading-snug font-extrabold text-ink">{text}</p>
        {about && <p className="mt-0.5 text-small leading-snug text-ink-muted">{about}</p>}
      </div>
      <button
        type="button"
        aria-label={t('common.dismiss')}
        onClick={() => setLeaving(true)}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full text-ink-muted hover:bg-surface-soft"
      >
        <Icon name="close" size={18} />
      </button>
    </li>
  );
}

const view = window.visualViewport;
function onViewChange(listener) {
  view?.addEventListener('resize', listener);
  view?.addEventListener('scroll', listener);
  return () => {
    view?.removeEventListener('resize', listener);
    view?.removeEventListener('scroll', listener);
  };
}
/** How much of the page's end the phone's keyboard covers, with everything fixed there. Zooming in is not that. */
function keyboardHeight() {
  if (!view || view.scale > 1.01) return 0;
  const covered = Math.round(window.innerHeight - view.height - view.offsetTop);
  return covered > 100 ? covered : 0;
}

/**
 * The one place messages about what was just done appear: centred just above the floating bar, the newest nearest
 * to it. Only the cards themselves take taps. Being a popover puts it above open dialogs as well.
 */
export function Toaster() {
  const layer = useRef(null);
  const toasts = useToasts();
  const newest = toasts.at(-1)?.id;
  useEffect(() => {
    const { current } = layer;
    if (!current.showPopover) return; // an older browser: it is simply fixed over the page
    if (current.matches(':popover-open')) current.hidePopover();
    if (newest) current.showPopover(); // again for each message: a dialog may have opened since
  }, [newest]);
  useEffect(() => clearToasts, []);
  const keyboard = useSyncExternalStore(onViewChange, keyboardHeight);
  return (
    <div
      ref={layer}
      popover="manual"
      style={keyboard ? { translate: `0 ${-keyboard}px` } : undefined}
      className="pointer-events-none fixed inset-x-0 top-auto bottom-toast z-60 m-0 h-auto w-full max-w-none overflow-visible border-0 bg-transparent p-0"
    >
      <ul aria-live="polite" className="flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} />
        ))}
      </ul>
    </div>
  );
}
