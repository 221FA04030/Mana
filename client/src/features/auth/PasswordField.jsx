import { useId, useState } from 'react';
import { inputClass } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';

/** A password input with a button that shows or hides what was typed. Error and hint as in Field. */
export function PasswordField({ label = 'Password', error, hint, ...input }) {
  const id = useId();
  const [isShown, setShown] = useState(false);
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isShown ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`${inputClass} pr-12`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setShown((shown) => !shown)}
          aria-label={isShown ? 'Hide password' : 'Show password'}
          aria-pressed={isShown}
          aria-controls={id}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-ink-muted hover:text-brand-green"
        >
          <Icon name={isShown ? 'visibility_off' : 'visibility'} size={20} />
        </button>
      </div>
      {note && (
        <p
          id={`${id}-note`}
          className={`text-[12px] ${error ? 'font-semibold text-coral-red' : 'text-ink-muted'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}
