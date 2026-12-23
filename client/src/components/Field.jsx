import { useId } from 'react';
import { Icon } from './Icon.jsx';
import { Notice } from './Notice.jsx';

const boxClass =
  'w-full rounded-control border border-border bg-surface px-3 text-reading text-ink aria-invalid:border-coral-red';
export const inputClass = `h-control ${boxClass}`;
/** Sign-in pages: taller, with room for an icon; the placeholder shows the label, which is read out all the same. */
const largeClass =
  'h-control-lg w-full rounded-card border border-leaf-line bg-surface/90 pr-4 pl-14 text-input text-bark transition-colors placeholder:text-ink-muted hover:border-leaf focus-visible:border-leaf aria-invalid:border-coral-red';

/** How a label reads when an icon stands beside it. */
export const IconLabel = ({ icon, children }) => (
  <span className="inline-flex items-center gap-2">
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-tile-green text-brand-green">
      <Icon name={icon} size={18} />
    </span>
    <span>{children}</span>
  </span>
);

/** A label, its control, and the hint or error under it. `children(props)` draws the control with `props`. A hidden label is still read out. */
export function LabelledControl({ label, error, hint, icon, size = 'md', isLabelHidden = false, children }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={`flex min-w-0 flex-col ${size === 'lg' ? 'gap-1.5' : icon ? 'gap-2' : 'gap-1'}`}>
      <label htmlFor={id} className={size === 'lg' || isLabelHidden ? 'sr-only' : 'text-body font-bold'}>
        {icon ? <IconLabel icon={icon}>{label}</IconLabel> : label}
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

const Mark = ({ name }) => (
  <Icon
    name={name}
    size={20}
    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-brand-green"
  />
);

/** `mark` is an icon inside the box. */
export const Field = ({ label, error, hint, size, mark, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint} size={size}>
    {({ className, ...props }) =>
      mark ? (
        <span className="relative block">
          <Mark name={mark} />
          <input {...props} className={`${className} pl-10`} {...input} />
        </span>
      ) : (
        <input {...props} className={className} {...input} />
      )
    }
  </LabelledControl>
);

/** `count` is how much is written: it shows against `maxLength`. */
export const TextArea = ({ label, error, hint, icon, count, isLabelHidden, ...input }) => (
  <LabelledControl label={label} error={error} hint={hint} icon={icon} isLabelHidden={isLabelHidden}>
    {(props) => (
      <span className="relative block">
        <textarea
          rows={4}
          {...props}
          className={`block py-2.5 ${boxClass} ${count === undefined ? '' : 'resize-none pb-8 leading-relaxed'}`}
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

/**
 * A labelled choice. `options` is { value: 'Label' }. With an `icon` beside its label, or a `mark`
 * inside the box, it has an arrow to match.
 */
export const Select = ({ label, options, error, hint, icon, mark, ...select }) => (
  <LabelledControl label={label} error={error} hint={hint} icon={icon}>
    {({ className, ...props }) => {
      const isStyled = icon || mark;
      const own = isStyled ? `appearance-none pr-10 ${mark ? 'pl-10' : ''}` : '';
      const control = (
        <select {...props} className={`${className} ${own}`} {...select}>
          {Object.entries(options).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      );
      if (!isStyled) return control;
      return (
        <span className="relative block">
          {mark && <Mark name={mark} />}
          {control}
          <Icon
            name="keyboard_arrow_down"
            size={22}
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-brand-green"
          />
        </span>
      );
    }}
  </LabelledControl>
);

/** One choice from two or three, side by side. `options` is { value: 'Label' }, `icons` is keyed the same way. */
export const ChoiceCards = ({ label, name, options, icons = {}, defaultValue, error }) => {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? id : undefined} className="min-w-0">
      <legend className="mb-1 text-body font-bold">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2.5">
        {Object.entries(options).map(([value, text]) => (
          <label
            key={value}
            className="flex min-h-control cursor-pointer items-center justify-center gap-2 rounded-control border border-border bg-surface-soft px-2 py-2 text-center text-body leading-tight font-semibold text-ink transition-colors has-checked:border-brand-green has-checked:bg-tile-green has-checked:text-brand-green-dark has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-green"
          >
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              className="sr-only"
            />
            {icons[value] && <Icon name={icons[value]} size={20} className="text-brand-green" />}
            {text}
          </label>
        ))}
      </div>
      {error && (
        <p id={id} className="mt-1 text-small font-semibold text-coral-red">
          {error}
        </p>
      )}
    </fieldset>
  );
};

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
