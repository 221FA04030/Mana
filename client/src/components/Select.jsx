import { inputClass } from './Field.jsx';

/** A labelled choice. `options` is { value: 'Label' }. */
export const Select = ({ label, options, error, hint, ...select }) => (
  <label className="flex flex-col gap-1 text-[13px] font-bold">
    {label}
    <select aria-invalid={Boolean(error)} className={`${inputClass} font-normal`} {...select}>
      {Object.entries(options).map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
    {(error || hint) && (
      <span
        className={`text-[12px] ${error ? 'font-semibold text-coral-red' : 'font-normal text-ink-muted'}`}
      >
        {error ?? hint}
      </span>
    )}
  </label>
);
