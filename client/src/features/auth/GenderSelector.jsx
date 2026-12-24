import { useId } from 'react';
import { Icon } from '../../components/Icon.jsx';
import { t } from '../../i18n/t.js';

const GENDERS = [
  {
    value: 'male',
    get label() {
      return t('auth.male');
    },
    icon: 'man',
  },
  {
    value: 'female',
    get label() {
      return t('auth.female');
    },
    icon: 'woman',
  },
];

export function GenderSelector({ error }) {
  const id = useId();
  return (
    <fieldset aria-describedby={error && id} className="min-w-0">
      <legend className="mb-1.5 text-reading font-semibold">{t('auth.gender')}</legend>
      <div className="grid grid-cols-2 gap-3">
        {GENDERS.map(({ value, label, icon }) => (
          <label
            key={value}
            className={`group relative flex h-control-lg cursor-pointer items-center justify-center gap-3 rounded-card border bg-surface/90 text-input font-bold transition-colors hover:border-leaf has-checked:border-leaf has-checked:bg-mint-top has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf ${error ? 'border-coral-red' : 'border-border-strong'}`}
          >
            <input
              type="radio"
              name="gender"
              value={value}
              aria-invalid={Boolean(error)}
              className="sr-only"
            />
            <span className="text-leaf-deep">
              <Icon name={icon} />
            </span>
            {label}
            <span className="absolute -top-2 -right-1.5 hidden h-6 w-6 items-center justify-center rounded-full bg-leaf text-on-color group-has-checked:flex">
              <Icon name="check" size={16} />
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={id} className="mt-1.5 text-small font-semibold text-coral-red">
          {error}
        </p>
      )}
    </fieldset>
  );
}
