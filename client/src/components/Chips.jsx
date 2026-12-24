import { Icon } from './Icon.jsx';
import { t, withWords } from '../i18n/t.js';

const LOOKS = {
  /** A row of words: kinds of food, topics. */
  pill: {
    item: 'inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-body font-bold whitespace-nowrap',
    on: 'border-brand-green bg-brand-green text-on-color',
    off: 'border-border bg-surface text-ink hover:border-border-strong',
    icon: 18,
  },
  /** Small pills on a page with several rows of them: Rentals. */
  compact: {
    item: 'inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-small font-bold whitespace-nowrap shadow-card',
    on: 'border-forest-mid bg-forest-mid text-on-color',
    off: 'border-border bg-surface text-ink hover:border-border-strong',
    icon: 18,
  },
  /** A row of pictures with their names: what is for sale, what kind of ride. */
  tile: {
    item: 'flex h-22 w-22 flex-col items-center justify-center gap-1.5 rounded-card border px-1 text-caption leading-tight font-bold shadow-card',
    on: 'border-brand-green bg-brand-green text-on-color',
    off: 'border-border bg-surface text-ink hover:border-border-strong',
    icon: 28,
  },
};

/**
 * One choice from a row that scrolls sideways, applied at once. `options` is [{ value, label, icon }]; the first
 * usually has the value '' and means everything.
 */
export function Chips({ label, options, value = '', onPick, look = 'pill' }) {
  const { item, on, off, icon: size } = LOOKS[look];
  return (
    <ul
      aria-label={label}
      className="no-scrollbar relative -mx-4 flex scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 py-0.5"
    >
      {options.map(({ value: own, label: text, icon }) => {
        const isOn = own === value;
        return (
          <li key={own} className="shrink-0">
            <button
              type="button"
              aria-pressed={isOn}
              onClick={() => onPick(own)}
              className={`transition-colors ${item} ${isOn ? on : off}`}
            >
              {icon && <Icon name={icon} size={size} className={isOn ? '' : 'text-brand-green'} />}
              {text}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const ALL = {
  get label() {
    return t('common.all');
  },
  icon: 'apps',
};
/** { flat: 'Flat' } as chips, with everything first. `icons` is keyed the same way. */
export const toChips = (options, icons = {}, all = ALL) => [
  withWords(all, { value: '', icon: Object.keys(icons).length ? all.icon : undefined }),
  ...Object.keys(options).map((value) => ({
    value,
    get label() {
      return options[value];
    },
    icon: icons[value],
  })),
];
