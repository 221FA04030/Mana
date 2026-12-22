import { useState } from 'react';
import { LabelledControl } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';

/** A password input with a button that shows or hides what was typed. Error and hint as in Field. */
export function PasswordField({ label = 'Password', error, hint, ...input }) {
  const [isShown, setShown] = useState(false);
  return (
    <LabelledControl label={label} error={error} hint={hint}>
      {({ className, ...props }) => (
        <div className="relative">
          <input
            {...props}
            type={isShown ? 'text' : 'password'}
            className={`${className} pr-12`}
            {...input}
          />
          <button
            type="button"
            onClick={() => setShown((shown) => !shown)}
            aria-label={isShown ? 'Hide password' : 'Show password'}
            aria-pressed={isShown}
            aria-controls={props.id}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-ink-muted hover:text-brand-green"
          >
            <Icon name={isShown ? 'visibility_off' : 'visibility'} size={20} />
          </button>
        </div>
      )}
    </LabelledControl>
  );
}
