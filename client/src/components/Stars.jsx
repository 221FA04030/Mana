import { useState } from 'react';
import { Icon } from './Icon.jsx';
import { counted, t, words } from '../i18n/t.js';

const ALL = [1, 2, 3, 4, 5];

/** Five stars, filled up to `value`. The number itself is read out instead of the pictures. */
export const Stars = ({ value, size = 16 }) => (
  <span className="inline-flex text-warning">
    <span className="sr-only">{t('common.valueOutOf5Stars', { value })}</span>
    {ALL.map((n) => (
      <Icon key={n} name={n <= Math.round(value) ? 'star_fill' : 'star'} size={size} />
    ))}
  </span>
);

/** Five bright stars beside a written score, filled to the half below it: 4.8 is four and a half. */
export const HalfStars = ({ value, size = 15 }) => (
  <span aria-hidden="true" className="inline-flex text-border">
    {ALL.map((n) => {
      const part = Math.floor(value * 2) / 2 - n + 1;
      return (
        <span key={n} className="relative inline-flex">
          <Icon name="star_fill" size={size} />
          {part > 0 && (
            <span
              className={`absolute inset-y-0 left-0 inline-flex overflow-hidden text-star ${part < 1 ? 'w-1/2' : 'w-full'}`}
            >
              <Icon name="star_fill" size={size} />
            </span>
          )}
        </span>
      );
    })}
  </span>
);

/** "4.8 (126)" on a card, "4.8 (126 reviews)" with `isLong`. */
export const RatingCount = ({ rating, count, isLong = false }) => (
  <span className="inline-flex items-center gap-1 text-small whitespace-nowrap tabular-nums">
    <Icon name="star_fill" size={16} className="text-warning" />
    <span className="sr-only">{t('common.rated')} </span>
    <span className="font-bold text-ink">{rating.toFixed(1)}</span>
    <span className="text-ink-muted">
      ({count}
      <span className={isLong ? '' : 'sr-only'}> {t(count === 1 ? 'counts.review' : 'counts.reviews')}</span>)
    </span>
  </span>
);

const WORDS = words({
  1: 'common.bad',
  2: 'common.poor',
  3: 'common.okay',
  4: 'common.good',
  5: 'common.excellent',
});

/** Choosing one to five stars in a form: radio buttons, so the keyboard and screen readers work as usual. */
export function StarPicker({ label, name, defaultValue, error }) {
  const [value, setValue] = useState(defaultValue ?? 0);
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-body font-bold">{label}</legend>
      <div className="flex items-center gap-3">
        <span className="-ml-1.5 inline-flex text-warning">
          {ALL.map((n) => (
            <label
              key={n}
              className="cursor-pointer rounded-control p-1.5 has-focus-visible:outline-2 has-focus-visible:outline-brand-green"
            >
              <input
                type="radio"
                name={name}
                value={n}
                checked={value === n}
                onChange={() => setValue(n)}
                className="sr-only"
              />
              <span className="sr-only">{counted(n, 'star', 'stars')}</span>
              <Icon name={n <= value ? 'star_fill' : 'star'} size={30} />
            </label>
          ))}
        </span>
        <span aria-hidden="true" className="text-small font-semibold text-ink-muted">
          {WORDS[value]}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-small font-semibold text-coral-red">
          {error}
        </p>
      )}
    </fieldset>
  );
}
