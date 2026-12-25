/** A switch with its name and what it does. */
export const Switch = ({ label, hint, isOn, disabled, onChange }) => (
  <label className="flex min-h-control items-center justify-between gap-4 py-1.5">
    <span className="min-w-0">
      <span className="block text-body font-bold">{label}</span>
      {hint && <span className="block text-small text-ink-muted">{hint}</span>}
    </span>
    <input
      type="checkbox"
      role="switch"
      className="h-6 w-6 shrink-0 accent-brand-green"
      checked={isOn}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
    />
  </label>
);
