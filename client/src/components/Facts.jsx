/** Label and value rows; a detail nobody gave is left out. */
export const Facts = ({ rows }) => (
  <dl className="divide-y divide-border rounded-2xl border border-border px-4">
    {rows
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-2.5 text-[13px]">
          <dt className="shrink-0 text-ink-muted">{label}</dt>
          <dd className="min-w-0 text-right font-bold break-words">{value}</dd>
        </div>
      ))}
  </dl>
);
