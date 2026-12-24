import { Icon } from '../../components/Icon.jsx';
import { formatMoment } from '../../lib/format.js';
import { t } from '../../i18n/t.js';

const LOOKS = {
  done: { icon: 'check', dot: 'bg-brand-green text-on-color', title: 'text-brand-green-dark' },
  now: {
    icon: 'hourglass_top',
    dot: 'bg-warning text-on-color ring-4 ring-tile-amber',
    title: 'text-gold-ink',
  },
  failed: {
    icon: 'close',
    dot: 'bg-coral-red text-on-color ring-4 ring-coral-flash',
    title: 'text-coral-deep',
  },
  next: { icon: null, dot: 'border-2 border-border-strong bg-surface', title: 'text-ink-muted' },
};
const SAID = {
  get done() {
    return t('common.done') + ' ';
  },
  get now() {
    return t('submissions.now') + ' ';
  },
  get failed() {
    return t('submissions.stopped') + ' ';
  },
  get next() {
    return t('submissions.stillToCome') + ' ';
  },
};

/** Steps from top to bottom, joined by a line that is green as far as things have got. */
export function Timeline({ steps }) {
  const last = steps.length - 1;
  // The step to look at: the one waiting or stopped, or the last when all are done.
  const waiting = steps.findIndex(({ state }) => state === 'now' || state === 'failed');
  const current = waiting === -1 ? last : waiting;
  return (
    <ol aria-label={t('submissions.progress')}>
      {steps.map(({ key, title, text, state, at }, i) => {
        const { icon, dot, title: words } = LOOKS[state];
        const isReached = steps[i + 1] && steps[i + 1].state !== 'next';
        return (
          <li
            key={key}
            aria-current={i === current ? 'step' : undefined}
            className="relative flex gap-4 pb-7 last:pb-0"
          >
            {i < last && (
              <span
                aria-hidden="true"
                className={`absolute top-8 bottom-0 left-4 w-0.5 -translate-x-1/2 ${isReached ? 'bg-brand-green' : 'bg-border'}`}
              />
            )}
            <span
              className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dot}`}
            >
              {icon && <Icon name={icon} size={18} />}
            </span>
            <div className="min-w-0 pt-1">
              <p className={`text-reading leading-tight font-extrabold ${words}`}>
                <span className="sr-only">{SAID[state]}</span>
                {title}
              </p>
              <p className="mt-0.5 text-body text-ink-muted">{text}</p>
              {at && <p className="mt-0.5 text-small text-ink-muted">{formatMoment(at)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
