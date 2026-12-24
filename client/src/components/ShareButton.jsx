import { useState } from 'react';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { floatingButtonClass } from './surfaces.js';
import { t } from '../i18n/t.js';

/** The phone's own share sheet where there is one; otherwise copies the link. `isFloating`: the round icon alone. */
export function ShareButton({ title, path, look = { variant: 'quiet' }, isFloating = false }) {
  const [note, setNote] = useState('');

  async function share() {
    const url = window.location.origin + path;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setNote(t('common.linkCopied'));
      }
    } catch (err) {
      // Closing the share sheet is a choice, not a failure.
      if (err.name !== 'AbortError') setNote(t('common.copyThisLinkUrl', { url }));
    }
  }

  if (isFloating) {
    return (
      <span className="relative inline-flex">
        <button type="button" aria-label={t('common.share')} onClick={share} className={floatingButtonClass}>
          <Icon name="share" size={20} />
        </button>
        <span
          role="status"
          className="absolute top-full right-0 z-1 mt-1 w-44 rounded-control bg-surface text-center text-small font-semibold break-all text-brand-green shadow-card not-empty:p-2"
        >
          {note}
        </span>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center">
      <Button onClick={share} {...look}>
        <Icon name="share" size={16} />
        {t('common.share')}
      </Button>
      <span role="status" className="text-small font-semibold break-all not-empty:ml-2 text-brand-green">
        {note}
      </span>
    </span>
  );
}
