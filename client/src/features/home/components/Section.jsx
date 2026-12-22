import { TextLink } from '../../../components/Button.jsx';
import { EmptyNote } from '../../../components/EmptyNote.jsx';
import { SectionHeading } from '../../../components/Heading.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { pulseClass } from '../../../components/Skeleton.jsx';

/** A Home section with its title, an optional line about it, and the way to its own page. */
export function Section({ id, title, about, seeAll, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-4">
        <div className="min-w-0">
          <SectionHeading id={`${id}-title`}>{title}</SectionHeading>
          {about && <p className="mt-0.5 text-small text-ink-muted">{about}</p>}
        </div>
        {seeAll && (
          <span className="flex shrink-0 items-center text-body text-brand-green">
            <TextLink to={seeAll}>
              See all<span className="sr-only">: {title}</span>
            </TextLink>
            <Icon name="chevron_right" size={18} />
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * The sideways row of cards every section uses, moved only by the person. `skeleton` is the card size, so
 * nothing jumps on load.
 */
export function Rail({ items, isLoading, empty, skeleton, children }) {
  if (isLoading) {
    return (
      <div role="status" aria-label="Loading" className="flex gap-3 overflow-hidden px-4 pb-1">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`shrink-0 ${pulseClass} ${skeleton}`} />
        ))}
      </div>
    );
  }
  if (!items.length)
    return (
      <div className="px-4">
        <EmptyNote>{empty}</EmptyNote>
      </div>
    );
  // `relative` keeps the cards' screen-reader text inside the carousel, not widening the page.
  return (
    <ul className="no-scrollbar relative flex snap-x snap-proximity scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 *:snap-start motion-safe:*:animate-rise">
      {items.map(children)}
    </ul>
  );
}
