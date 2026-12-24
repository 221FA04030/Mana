import { t } from '../i18n/t.js';
import { isOptional, withoutOptional } from '../lib/labels.js';

/** A form label's words, with a star when it must be answered. "Menu (optional)" shows a quiet (Optional) instead. */
export const AskLabel = ({ children }) => (
  <>
    {withoutOptional(children)}{' '}
    {isOptional(children) ? (
      <span className="font-normal text-ink-muted">{t('common.optional')}</span>
    ) : (
      <span className="text-coral-red">*</span>
    )}
  </>
);
