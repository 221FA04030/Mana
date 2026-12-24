import { useEffect, useId, useRef } from 'react';
import { SectionHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

const PLACES = {
  middle: 'm-auto w-[min(28rem,calc(100vw-2rem))] rounded-card',
  sheet:
    'mx-0 mt-auto mb-0 w-full max-w-none rounded-t-panel pb-[env(safe-area-inset-bottom)] motion-safe:animate-slide-up sm:m-auto sm:w-[min(28rem,calc(100vw-2rem))] sm:rounded-card',
};

/** A question or short form over the page. It is open for as long as it is on the page; Escape closes it. `isSheet`: on a phone it comes up from the bottom edge. */
export function Dialog({ title, onClose, isSheet = false, children }) {
  const dialog = useRef(null);
  const id = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === dialog.current && onClose()}
      className={`${PLACES[isSheet ? 'sheet' : 'middle']} bg-surface p-0 text-ink shadow-float backdrop:bg-scrim/50`}
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <SectionHeading id={id}>{title}</SectionHeading>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="-mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface-soft"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
