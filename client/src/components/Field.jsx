import { useId } from 'react';
import { Notice } from './Notice.jsx';

const boxClass =
  'w-full rounded-control border border-border bg-surface px-3 text-reading text-ink aria-invalid:border-coral-red';
export const inputClass = `h-control ${boxClass}`;

/** A label, its control, and the hint or error under it. `children(props)` draws the control with `props`. */
export function LabelledControl({ label, error, hint, children }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-body font-bold">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': note ? `${id}-note` : undefined,
        className: inputClass,
      })}
      {note && (
        <p
          id={`${id}-note`}
          className={`text-small ${error ? 'font-semibold text-coral-red' : 'text-ink-muted'}`}
        >
          {note}
        </p>
      )}
    </div>
  );
}

export const Field = ({ label, error, hint, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint}>
    {(props) => <input {...props} {...input} />}
  </LabelledControl>
);

export const TextArea = ({ label, error, hint, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint}>
    {(props) => <textarea rows={4} {...props} className={`py-2.5 ${boxClass}`} {...input} />}
  </LabelledControl>
);

/** A labelled choice. `options` is { value: 'Label' }. */
export const Select = ({ label, options, error, hint, ...select }) => (
  <LabelledControl label={label} error={error} hint={hint}>
    {(props) => (
      <select {...props} {...select}>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    )}
  </LabelledControl>
);

/** The frame of every form. The server does the checking, so its messages show instead of the browser's. */
export const Form = ({ children, ...form }) => (
  <form noValidate className="flex w-full max-w-form flex-col gap-3" {...form}>
    {children}
  </form>
);

/** An error that belongs to the whole form, not to one field. */
export function FormError({ error }) {
  if (!error || Object.keys(error.fields ?? {}).length) return null;
  return (
    <Notice tone="error" role="alert">
      {error.message}
    </Notice>
  );
}
