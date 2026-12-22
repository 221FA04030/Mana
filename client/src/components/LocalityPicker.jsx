import { useRef } from 'react';
import { useLocality } from '../app/LocalityContext.jsx';
import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { SectionHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { BrandMark } from './Logo.jsx';

/** The brand block of the header; pressing it opens the list of localities. */
export function LocalityPicker() {
  const { locality, choose } = useLocality();
  const dialog = useRef(null);
  const place = locality === ALL_TENALI ? 'Tenali, Andhra Pradesh' : `${locality}, Tenali`;

  function pick(next) {
    choose(next);
    dialog.current.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current.showModal()}
        className="flex min-h-control min-w-0 items-center gap-2 text-left"
      >
        <BrandMark />
        <span className="min-w-0">
          <span className="block text-title leading-none font-extrabold text-brand-green-dark">
            ManaTenali
          </span>
          <span className="mt-1 flex items-center gap-0.5 text-caption font-semibold text-ink">
            <Icon name="location_on" size={13} className="text-brand-green" />
            <span className="truncate">{place}</span>
            <Icon name="keyboard_arrow_down" size={16} className="text-brand-green" />
          </span>
        </span>
        <span className="sr-only">Change locality</span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="locality-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded-card bg-surface p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="p-4">
          <div className="mb-2 flex items-center justify-between">
            <SectionHeading id="locality-title">Choose your locality</SectionHeading>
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
                  className={`flex min-h-11 w-full items-center justify-between rounded-control px-3 text-left text-reading font-semibold hover:bg-surface-soft ${name === locality ? 'text-brand-green' : ''}`}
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
