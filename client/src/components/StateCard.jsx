import { Button } from './Button.jsx';
import { PageHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { cardClass } from './surfaces.js';
import { t } from '../i18n/t.js';

/** One look for "nothing here", "no account" and "could not load". `isPage`: it is all the page has, so its title is the h1. */
export function StateCard({ icon, title, children, action, role, isPage = false }) {
  return (
    <div role={role} className={`flex flex-col items-center gap-2 px-6 py-8 text-center ${cardClass}`}>
      <span className="mb-1 inline-flex h-16 w-16 items-center justify-center rounded-full bg-tile-green text-brand-green">
        <Icon name={icon} size={32} />
      </span>
      {isPage ? (
        <PageHeading>{title}</PageHeading>
      ) : (
        <p className="text-title leading-tight font-extrabold text-ink">{title}</p>
      )}
      {children && <p className="max-w-sm text-body text-ink-muted">{children}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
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
