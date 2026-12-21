import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { inputClass } from './Field.jsx';

/** A locality for a form; an older value that is no longer in the list stays selectable. */
export function LocalitySelect({ label = 'Locality', defaultValue, emptyLabel, error }) {
  const known = LOCALITIES.filter((name) => name !== ALL_TENALI);
  const names = defaultValue && !known.includes(defaultValue) ? [defaultValue, ...known] : known;
  return (
    <label className="flex flex-col gap-1 text-[13px] font-bold">
      {label}
      <select
        name="locality"
        defaultValue={defaultValue ?? ''}
        aria-invalid={Boolean(error)}
        className={`${inputClass} font-normal`}
      >
        <option value="">{emptyLabel}</option>
        {names.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      {error && <span className="text-[12px] font-semibold text-coral-red">{error}</span>}
    </label>
  );
}
