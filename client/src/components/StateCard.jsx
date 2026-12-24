import { Button } from './Button.jsx';
import { PageHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

/** One look for "nothing here", "no account" and "could not load". `isPage`: it is all the page has, so its title is the h1. */
export function StateCard({ icon, title, children, action, role, isPage = false }) {
  return (
    <div
      role={role}
      className="flex flex-col items-center gap-2 rounded-card border border-border bg-surface-soft px-6 py-8 text-center"
    >
      <Icon name={icon} size={28} className="text-ink-muted" />
      {isPage ? (
        <PageHeading>{title}</PageHeading>
      ) : (
        <p className="text-reading font-bold text-ink">{title}</p>
      )}
      {children && <p className="max-w-sm text-small leading-snug text-ink-muted">{children}</p>}
      {action}
    </div>
  );
}

export function LoadError({ title, error, onRetry }) {
  const retry = <Button onClick={() => onRetry()}>{t('common.tryAgain')}</Button>;
  return (
    <StateCard role="alert" icon="cloud_off" title={title} action={retry}>
      {error.message}
    </StateCard>
  );
}
