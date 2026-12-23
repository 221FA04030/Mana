import { useEffect, useRef, useState } from 'react';
import { clearToasts, dismissToast, useToasts } from '../lib/toast.js';
import { Icon } from './Icon.jsx';

const TONES = {
  success: {
    icon: 'check_circle',
    box: 'border-brand-green/30 bg-tile-green text-brand-green-dark',
    mark: 'bg-brand-green text-surface',
    stays: 4000,
  },
  error: {
    icon: 'error',
    box: 'border-coral-red/30 bg-coral-flash text-coral-deep',
    mark: 'bg-coral-red text-surface',
    stays: 6000,
  },
  pending: {
    icon: 'hourglass_top',
    box: 'border-warning/40 bg-tile-amber text-gold-ink',
    mark: 'bg-warning text-surface',
    stays: 6000,
  },
};
const LEAVING_MS = 200; // as long as --animate-toast-out

function Toast({ id, tone, text }) {
  const { icon, box, mark, stays } = TONES[tone];
  const [isLeaving, setLeaving] = useState(false);
  useEffect(() => {
    const timer = isLeaving
      ? setTimeout(() => dismissToast(id), LEAVING_MS)
      : setTimeout(() => setLeaving(true), stays);
    return () => clearTimeout(timer);
  }, [id, isLeaving, stays]);
  return (
    <li
      className={`pointer-events-auto flex w-full max-w-narrow items-center gap-3 rounded-card border py-2 pr-1.5 pl-3 shadow-float ${box} ${isLeaving ? 'motion-safe:animate-toast-out' : 'motion-safe:animate-toast-in'}`}
    >
      <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${mark}`}>
        <Icon name={icon} size={20} />
      </span>
      <p className="min-w-0 flex-1 text-body leading-snug font-bold break-words">{text}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setLeaving(true)}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface/60"
      >
        <Icon name="close" size={18} />
      </button>
    </li>
  );
}

/**
 * The one place messages about what was just done appear: the top of the screen, clear of the floating bar and of
 * the buttons at the end of forms. Being a popover puts it above open dialogs as well.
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
  return (
    <div
      ref={layer}
      popover="manual"
      className="pointer-events-none fixed inset-x-0 top-0 bottom-auto z-60 m-0 h-auto w-full max-w-none overflow-visible border-0 bg-transparent p-0 pt-[env(safe-area-inset-top)]"
    >
      <ul aria-live="polite" className="flex flex-col items-center gap-2 p-3">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} />
        ))}
      </ul>
    </div>
  );
}
