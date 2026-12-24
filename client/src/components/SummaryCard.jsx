import { Icon } from './Icon.jsx';
import { cardClass } from './surfaces.js';
import { t } from '../i18n/t.js';

/**
 * The first card of an item's page: what it costs or when it is, the facts people look for ([{ icon, label, value }],
 * leaving out what nobody gave), and how to get in touch.
 */
export function SummaryCard({ lead, facts, children }) {
  const known = facts.filter(({ value }) => value);
  return (
    <section aria-label={t('common.atAGlance')} className={`flex flex-col gap-3 p-4 ${cardClass}`}>
      {lead}
      {known.length > 0 && (
        <dl className="flex flex-col gap-2.5">
          {known.map(({ icon, label, value }) => (
            <div key={label} className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-tile-green text-brand-green">
                <Icon name={icon} size={20} />
              </span>
              <div className="min-w-0">
                <dt className="text-caption text-ink-muted">{label}</dt>
                <dd className="text-body leading-tight font-bold break-words">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

/** The price at the top of the summary: "₹900 to ₹1,500 a night". */
export const LeadPrice = ({ per, children }) => (
  <p className="text-headline leading-tight font-extrabold text-brand-green tabular-nums">
    {children}
    {per && <span className="text-body font-semibold text-ink-muted"> {per}</span>}
  </p>
);
