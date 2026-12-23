import { useState } from 'react';
import { Icon } from './Icon.jsx';

const ALL = [1, 2, 3, 4, 5];

/** Five stars, filled up to `value`. The number itself is read out instead of the pictures. */
export const Stars = ({ value, size = 16 }) => (
  <span className="inline-flex text-warning">
    <span className="sr-only">{value} out of 5 stars</span>
    {ALL.map((n) => (
      <Icon key={n} name={n <= Math.round(value) ? 'star_fill' : 'star'} size={size} />
    ))}
  </span>
);

/** "4.8 (126)" on a card, "4.8 (126 reviews)" with `isLong`; `isSmall` where it shares a narrow line. */
export const RatingCount = ({ rating, count, isLong = false, isSmall = false }) => (
  <span
    className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${isSmall ? 'text-caption' : 'text-small'}`}
  >
    <Icon name="star_fill" size={16} className="text-warning" />
    <span className="sr-only">Rated </span>
    <span className="font-bold text-ink">{rating.toFixed(1)}</span>
    <span className="text-ink-muted">
      ({count}
      <span className={isLong ? '' : 'sr-only'}> {count === 1 ? 'review' : 'reviews'}</span>)
    </span>
  </span>
);

const WORDS = { 1: 'Bad', 2: 'Poor', 3: 'Okay', 4: 'Good', 5: 'Excellent' };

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
              <span className="sr-only">
                {n} {n === 1 ? 'star' : 'stars'}
              </span>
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
