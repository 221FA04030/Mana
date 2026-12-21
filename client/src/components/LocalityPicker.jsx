import { useRef } from 'react';
import { useLocality } from '../app/LocalityContext.jsx';
import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { Icon } from './Icon.jsx';

/** The brand block of the header; pressing it opens the list of localities. */
export function LocalityPicker() {
  const { locality, choose } = useLocality();
  const dialog = useRef(null);
  const place = locality === ALL_TENALI ? 'Tenali, AP' : `${locality} · Tenali, AP`;

  function pick(next) {
    choose(next);
    dialog.current.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current.showModal()}
        className="flex min-w-0 items-center gap-2 text-left"
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-green text-surface">
          <Icon name="location_on" size={18} />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1 text-brand-green-deep">
            <span className="text-[15px] leading-none font-extrabold">Mana Tenali</span>
            <Icon name="keyboard_arrow_down" size={16} />
          </span>
          <span className="mt-0.5 block truncate text-[11px] font-semibold text-brand-green-dark">
            {place}
          </span>
        </span>
        <span className="sr-only">Change locality</span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="locality-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-2xl bg-surface p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="locality-title" className="text-[17px] font-extrabold">
              Choose your locality
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => dialog.current.close()}
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-soft"
            >
              <Icon name="close" size={20} />
            </button>
          </div>
          <ul>
            {LOCALITIES.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={name === locality}
                  onClick={() => pick(name)}
                  className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-[14px] font-semibold hover:bg-surface-soft ${name === locality ? 'text-brand-green' : ''}`}
                >
                  {name}
                  {name === locality && <Icon name="check" size={18} />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
