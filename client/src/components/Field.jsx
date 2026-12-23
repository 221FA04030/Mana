import { useId } from 'react';
import { Icon } from './Icon.jsx';
import { Notice } from './Notice.jsx';

const boxClass =
  'w-full rounded-control border border-border bg-surface px-3 text-reading text-ink aria-invalid:border-coral-red';
export const inputClass = `h-control ${boxClass}`;
/** Sign-in pages: taller, with room for an icon; the placeholder shows the label, which is read out all the same. */
const largeClass =
  'h-control-lg w-full rounded-card border border-leaf-line bg-surface/90 pr-4 pl-14 text-input text-bark transition-colors placeholder:text-ink-muted hover:border-leaf focus-visible:border-leaf aria-invalid:border-coral-red';

/** A label, its control, and the hint or error under it. `children(props)` draws the control with `props`. */
export function LabelledControl({ label, error, hint, size = 'md', children }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={`flex min-w-0 flex-col ${size === 'lg' ? 'gap-1.5' : 'gap-1'}`}>
      <label htmlFor={id} className={size === 'lg' ? 'sr-only' : 'text-body font-bold'}>
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': note ? `${id}-note` : undefined,
        className: size === 'lg' ? largeClass : inputClass,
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

export const Field = ({ label, error, hint, size, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint} size={size}>
    {(props) => <input {...props} {...input} />}
  </LabelledControl>
);

/** `icon` stands at the start of the first line. `count` is how much is written: it shows against `maxLength`. */
export const TextArea = ({ label, error, hint, icon, count, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint}>
    {(props) => (
      <span className="relative block">
        {icon && <Icon name={icon} size={20} className="absolute top-3 left-3 text-brand-green" />}
        <textarea
          rows={4}
          {...props}
          className={`block py-2.5 ${boxClass} ${icon ? 'pl-10' : ''} ${count === undefined ? '' : 'pb-8'}`}
          {...input}
        />
        {count !== undefined && (
          <span className="pointer-events-none absolute right-3 bottom-2 rounded-full bg-surface px-1 text-small text-ink-muted tabular-nums">
            {count}/{input.maxLength}
          </span>
        )}
      </span>
    )}
  </LabelledControl>
);

/** A labelled choice. `options` is { value: 'Label' }. With an `icon` it has its own arrow to match. */
export const Select = ({ label, options, error, hint, icon, ...select }) => (
  <LabelledControl label={label} error={error} hint={hint}>
    {({ className, ...props }) => {
      const control = (
        <select
          {...props}
          className={`${className} ${icon ? 'appearance-none pr-10 pl-10' : ''}`}
          {...select}
        >
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      );
      if (!icon) return control;
      const mark = 'pointer-events-none absolute top-1/2 -translate-y-1/2 text-brand-green';
      return (
        <span className="relative block">
          <Icon name={icon} size={20} className={`${mark} left-3`} />
          {control}
          <Icon name="keyboard_arrow_down" size={22} className={`${mark} right-3`} />
        </span>
      );
    }}
  </LabelledControl>
);

/** Any number of choices from a few, as boxes to tick: read them with FormData.getAll(name). */
export const CheckGroup = ({ label, name, options, defaultValue = [] }) => (
  <fieldset className="flex flex-col gap-2">
    <legend className="mb-1 text-body font-bold">{label}</legend>
    <div className="grid grid-cols-2 gap-2">
      {Object.entries(options).map(([value, text]) => (
        <label
          key={value}
          className="flex min-h-control items-center gap-2 rounded-control border border-border bg-surface px-3 text-body"
        >
          <input
            type="checkbox"
            name={name}
            value={value}
            defaultChecked={defaultValue.includes(value)}
            className="h-4 w-4"
          />
          {text}
        </label>
      ))}
    </div>
  </fieldset>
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
