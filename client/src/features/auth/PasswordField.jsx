import { useState } from 'react';
import { LabelledControl } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { FieldIcon } from './AuthInput.jsx';
import { MIN_PASSWORD } from './problems.js';

/** The one rule a new password has, ticked off as soon as it is met. */
const Rule = ({ isMet }) => (
  <span className={`flex items-center gap-1 ${isMet ? 'font-semibold text-brand-green-dark' : ''}`}>
    {isMet && <Icon name="check" size={16} />}
    At least {MIN_PASSWORD} characters{isMet && <span className="sr-only">: done</span>}
  </span>
);

/** A password input with a button that shows or hides what was typed. `isNew` shows the rule for choosing one. */
export function PasswordField({ label = 'Password', error, size, isNew = false, ...input }) {
  const [isShown, setShown] = useState(false);
  const [length, setLength] = useState(0);
  return (
    <LabelledControl
      label={label}
      error={error}
      size={size}
      hint={isNew ? <Rule isMet={length >= MIN_PASSWORD} /> : undefined}
    >
      {({ className, ...props }) => (
        <div className="relative">
          {size === 'lg' && <FieldIcon name="lock" />}
          <input
            {...props}
            placeholder={size === 'lg' ? label : undefined}
            type={isShown ? 'text' : 'password'}
            autoCapitalize="none"
            spellCheck={false}
            className={`${className} pr-13`}
            onChange={(event) => setLength(event.target.value.length)}
            {...input}
          />
          <button
            type="button"
            onClick={() => setShown((shown) => !shown)}
            aria-label={isShown ? 'Hide password' : 'Show password'}
            aria-pressed={isShown}
            aria-controls={props.id}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-control text-ink-muted transition-colors hover:text-brand-green"
          >
            <Icon name={isShown ? 'visibility' : 'visibility_off'} size={20} />
          </button>
        </div>
      )}
    </LabelledControl>
  );
}
