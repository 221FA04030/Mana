import { useRef } from 'react';
import { useLocality } from '../app/LocalityContext.jsx';
import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { Icon } from './Icon.jsx';

/** The header's "where": pressing it opens the list of localities. */
export function LocalityPicker() {
  const { locality, choose } = useLocality();
  const dialog = useRef(null);
  const place = locality === ALL_TENALI ? 'Tenali' : locality;

  function pick(next) {
    choose(next);
    dialog.current.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current.showModal()}
        className="flex h-11 min-w-0 items-center gap-1 text-[14px] font-semibold"
      >
        <Icon name="location_on" size={18} className="opacity-80" />
        <span className="truncate">{place}</span>
        <Icon name="keyboard_arrow_down" size={18} />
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
