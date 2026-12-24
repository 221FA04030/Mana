import { TextLink } from '../../../components/Button.jsx';
import { EmptyNote } from '../../../components/EmptyNote.jsx';
import { SectionHeading } from '../../../components/Heading.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { pulseClass } from '../../../components/Skeleton.jsx';
import { t } from '../../../i18n/t.js';

/** A Home section with its title, an optional line about it, and the way to its own page. `isMarked` draws the green bar beside it, `icon` a round green picture instead. */
export function Section({
  id,
  title,
  about,
  seeAll,
  seeAllLabel = t('common.seeAll'),
  isMarked = false,
  icon,
  children,
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-4">
        {isMarked && (
          <span
            aria-hidden="true"
            className="h-9 w-1.5 shrink-0 rounded-full bg-linear-to-b from-brand-green from-60% to-mint-hero"
          />
        )}
        {icon && (
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-green text-on-color"
          >
            <Icon name={icon} size={22} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <SectionHeading id={`${id}-title`}>{title}</SectionHeading>
          {about && <p className="mt-0.5 text-small text-ink-muted">{about}</p>}
        </div>
        {seeAll && (
          <span className="flex shrink-0 items-center gap-1 text-body text-brand-green">
            <TextLink to={seeAll}>
              {seeAllLabel}
              <span className="sr-only">: {title}</span>
            </TextLink>
            <Icon name="arrow_forward" size={18} />
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

/** The first `most` of a section's items in a grid, nothing hidden to the side. `skeleton` is a card's height. */
export function TileGrid({ items, isLoading, empty, most, className, skeleton, children }) {
  const grid = `relative grid gap-2.5 px-4 md:gap-3 ${className}`;
  if (isLoading) {
    return (
      <div role="status" aria-label={t('common.loading')} className={grid}>
        {Array.from({ length: most }, (_, n) => (
          <div key={n} className={`${pulseClass} ${skeleton}`} />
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
  return (
    <ul className={`${grid} motion-safe:*:animate-rise`}>
      {items.slice(0, most).map((item) => (
        <li key={item.id} className="min-w-0">
          {children(item)}
        </li>
      ))}
    </ul>
  );
}

/**
 * The sideways row of cards of Community and what follows Events, moved only by the person. `skeleton` is the card size, so
 * nothing jumps on load.
 */
export function Rail({ items, isLoading, empty, skeleton, children }) {
  if (isLoading) {
    return (
      <div role="status" aria-label={t('common.loading')} className="flex gap-2.5 overflow-hidden px-4 pb-2">
        {[0, 1, 2].map((n) => (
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
    <ul className="no-scrollbar relative flex snap-x snap-proximity scroll-px-4 gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-2 *:snap-start motion-safe:*:animate-rise">
      {items.map(children)}
    </ul>
  );
}
