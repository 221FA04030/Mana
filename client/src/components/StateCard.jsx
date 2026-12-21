import { Icon } from './Icon.jsx';

const pill =
  'rounded-full bg-brand-green px-4 py-2 text-[13px] font-bold text-surface hover:bg-brand-green-dark';
export { pill as pillButton };

/** One look for "nothing here", "no account" and "could not load" messages. */
export function StateCard({ icon, title, children, action, role }) {
  return (
    <div
      role={role}
      className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface-soft px-6 py-8 text-center"
    >
      <Icon name={icon} size={28} className="text-ink-muted" />
      <p className="text-[14px] font-bold text-ink">{title}</p>
      {children && <p className="max-w-sm text-[12px] leading-snug text-ink-muted">{children}</p>}
      {action}
    </div>
  );
}

export function LoadError({ title, error, onRetry }) {
  const retry = (
    <button type="button" onClick={() => onRetry()} className={pill}>
      Try again
    </button>
  );
  return (
    <StateCard role="alert" icon="cloud_off" title={title} action={retry}>
      {error.message}
    </StateCard>
  );
}
