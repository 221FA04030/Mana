import { t } from '../i18n/t.js';

export const pulseClass = 'rounded-card bg-tile-gray motion-safe:animate-pulse';

/** Holds the place of one thing that is loading. `className` is its size. */
export const Skeleton = ({ className = 'h-40' }) => (
  <div role="status" aria-label={t('common.loading')} className={`${pulseClass} ${className}`} />
);
