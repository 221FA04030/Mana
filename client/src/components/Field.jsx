import { useId } from 'react';

export const inputClass =
  'h-11 w-full rounded-xl border border-border bg-surface px-3 text-[14px] text-ink aria-invalid:border-coral-red';

/** A labelled input with its hint and error tied to it for screen readers. */
export function Field({ label, error, hint, ...input }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `${id}-note` : undefined}
        className={inputClass}
        {...input}
      />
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

/** An error that belongs to the whole form, not to one field. */
export function FormError({ error }) {
  if (!error || Object.keys(error.fields ?? {}).length) return null;
  return (
    <p role="alert" className="rounded-xl bg-coral-flash px-3 py-2 text-[13px] font-semibold text-coral-red">
      {error.message}
    </p>
  );
}
