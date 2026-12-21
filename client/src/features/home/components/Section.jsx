import { Link } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';

export const MoreLink = ({ to, children }) => (
  <Link
    to={to}
    className="group inline-flex min-h-11 shrink-0 items-center gap-1 text-[14px] font-semibold text-brand-green"
  >
    <span className="group-hover:underline">{children}</span>
    <Icon name="arrow_forward" size={16} />
  </Link>
);

/** A Home section: its heading, one line of context when it helps, and the way to its own page. */
export function Section({ id, title, note, more, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="wrap">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2
            id={`${id}-title`}
            className="font-display text-[24px] leading-tight font-bold tracking-tight md:text-[30px]"
          >
            {title}
          </h2>
          {note && <p className="text-[14px] text-ink-muted">{note}</p>}
        </div>
        {more && <MoreLink to={more.to}>{more.label}</MoreLink>}
      </div>
      {children}
    </section>
  );
}

/** Nothing published yet: says so, and offers the one thing that would change it. */
export const Empty = ({ children, to, action }) => (
  <p className="border-y border-border py-6 text-[15px] text-ink-muted">
    {children}{' '}
    <Link to={to} className="font-semibold text-brand-green underline">
      {action}
    </Link>
  </p>
);

/** Holds a section's place while it loads. */
export const Loading = ({ className }) => (
  <div
    role="status"
    aria-label="Loading"
    className={`rounded-lg bg-tile-gray motion-safe:animate-pulse ${className}`}
  />
);

/** A row that scrolls sideways. `relative` keeps hidden text inside it, not widening the page. */
export const Rail = ({ children }) => (
  <ul className="no-scrollbar relative -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 md:-mx-6 md:scroll-px-6 md:px-6">
    {children}
  </ul>
);
