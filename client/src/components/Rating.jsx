import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

export const Rating = ({ value }) => (
  <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-ink tabular-nums">
    <Icon name="star_fill" size={13} />
    <span className="sr-only">{t('common.rated')} </span>
    {value.toFixed(1)}
  </span>
);
