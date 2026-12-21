import { Link } from 'react-router-dom';

/**
 * A Home section. Some hold two modules (bikes and cars): `anchors` are shortcut targets
 * that must exist even when no card carries them.
 */
export function Section({ id, anchors = [], title, seeAll, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      {anchors.map((anchor) => (
        <span key={anchor} id={anchor} className="absolute" />
      ))}
      <div className="flex items-center justify-between px-4">
        <h2 id={`${id}-title`} className="text-[17px] font-extrabold text-ink">
          {title}
        </h2>
        {seeAll && (
          <Link to={seeAll} className="text-[12px] font-bold text-brand-green">
            See All<span className="sr-only">: {title}</span>
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export function EmptyNote({ children }) {
  return (
    <p className="mx-4 rounded-2xl border border-dashed border-border bg-surface-soft px-4 py-5 text-center text-[12px] text-ink-muted">
      {children}
    </p>
  );
}

const pulse = 'rounded-2xl bg-tile-gray motion-safe:animate-pulse';

/** The horizontal carousel most sections use. `skeleton` is the card size, so nothing jumps on load. */
export function Rail({ items, isLoading, empty, skeleton, children }) {
  if (isLoading) {
    return (
      <div role="status" aria-label="Loading" className="flex gap-3 overflow-hidden px-4 pb-1">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className={`shrink-0 ${pulse} ${skeleton}`} />
        ))}
      </div>
    );
  }
  if (!items.length) return <EmptyNote>{empty}</EmptyNote>;
  // `relative` keeps the cards' screen-reader text inside the carousel, not widening the page.
  return (
    <ul className="no-scrollbar relative flex gap-3 overflow-x-auto px-4 pb-1">{items.map(children)}</ul>
  );
}

/** Full-width cards: one column on phones, two from tablets up. */
export function Stack({ id, items, isLoading, empty, skeleton, children }) {
  if (isLoading) return <div role="status" aria-label="Loading" className={`mx-4 ${pulse} ${skeleton}`} />;
  if (!items.length) return <EmptyNote>{empty}</EmptyNote>;
  return (
    <ul id={id} className="grid gap-3 px-4 md:grid-cols-2">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          {children(item)}
        </li>
      ))}
    </ul>
  );
}
