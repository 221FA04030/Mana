import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { Select } from './Field.jsx';

/** A locality for a form; an older value that is no longer in the list stays selectable. */
export function LocalitySelect({ label = 'Locality', defaultValue, emptyLabel, error, icon, mark }) {
  const known = LOCALITIES.filter((name) => name !== ALL_TENALI);
  const names = defaultValue && !known.includes(defaultValue) ? [defaultValue, ...known] : known;
  return (
    <Select
      label={label}
      name="locality"
      options={{ '': emptyLabel, ...Object.fromEntries(names.map((name) => [name, name])) }}
      defaultValue={defaultValue ?? ''}
      error={error}
      icon={icon}
      mark={mark}
    />
  );
}
