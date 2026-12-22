import { TextLink } from '../../../components/Button.jsx';
import { EmptyNote } from '../../../components/EmptyNote.jsx';
import { SectionHeading } from '../../../components/Heading.jsx';
import { pulseClass } from '../../../components/Skeleton.jsx';
import { WIDE_GRID } from '../../../components/surfaces.js';

/** A Home section with its title and the way to its own page. */
export function Section({ id, title, seeAll, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-4">
        <SectionHeading id={`${id}-title`}>{title}</SectionHeading>
        {seeAll && (
          <span className="shrink-0 text-body">
            <TextLink to={seeAll}>
              See All<span className="sr-only">: {title}</span>
            </TextLink>
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

/** The horizontal carousel most sections use. `skeleton` is the card size, so nothing jumps on load. */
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
    <ul className="no-scrollbar relative flex gap-3 overflow-x-auto px-4 pb-1">{items.map(children)}</ul>
  );
}

/** Full-width cards: one column on phones, two from tablets up. */
export function Stack({ items, isLoading, empty, skeleton, children }) {
  if (isLoading)
    return (
      <div role="status" aria-label="Loading" className={`px-4 ${WIDE_GRID}`}>
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`${pulseClass} ${skeleton}`} />
        ))}
      </div>
    );
  if (!items.length)
    return (
      <div className="px-4">
        <EmptyNote>{empty}</EmptyNote>
      </div>
    );
  return (
    <ul className={`px-4 ${WIDE_GRID}`}>
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          {children(item)}
        </li>
      ))}
    </ul>
  );
}
