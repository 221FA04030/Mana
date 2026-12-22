import { Icon } from './Icon.jsx';

/** The few facts people look for first, each with its icon: [{ icon, label, value }]. What nobody gave is left out. */
export function SpecTiles({ specs }) {
  const known = specs.filter(({ value }) => value);
  if (!known.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-2.5">
      {known.map(({ icon, label, value }) => (
        <div
          key={label}
          className="flex min-w-0 items-center last:odd:col-span-2 gap-2.5 rounded-control border border-border bg-surface p-3"
        >
          <Icon name={icon} size={22} className="text-brand-green" />
          <div className="min-w-0">
            <dt className="text-caption text-ink-muted">{label}</dt>
            <dd className="text-body leading-tight font-bold break-words">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
