import { Badge } from '../../components/Badge.jsx';
import { CardLink } from '../../components/CardLink.jsx';
import { HeadingMark, SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { IconTile } from '../../components/IconTile.jsx';
import { cardClass } from '../../components/surfaces.js';
import { Link } from 'react-router-dom';
import { t } from '../../i18n/t.js';

/** A part of Profile under its marked heading. */
export const ProfileSection = ({ id, title, children }) => (
  <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
    <div className="flex items-center gap-2.5">
      <HeadingMark />
      <SectionHeading id={id}>{title}</SectionHeading>
    </div>
    {children}
  </section>
);

/** Where the arrow would be, on something Mana Tenali does not have: it says so and leads nowhere. */
const NotYet = () => (
  <span className="shrink-0 leading-tight whitespace-nowrap">
    <Badge tone="gray">
      {t('account.notYet')}
      <span className="sr-only"> {t('account.available')}</span>
    </Badge>
  </span>
);
const Arrow = ({ className = 'text-ink-muted' }) => (
  <Icon name="chevron_right" size={20} className={className} />
);

/** One of the shortcuts under My Activity. Without `to` it is not a link. */
export function ActivityCard({ to, icon, title, about }) {
  const card = (
    <span className={`relative flex h-full flex-col gap-2 p-2.5 sm:p-4 ${cardClass}`}>
      <span className="flex items-start justify-between">
        <IconTile icon={icon} tile="green" size="sm" />
        {to ? (
          <Arrow className="mt-1 text-brand-green" />
        ) : (
          <span className="absolute top-1 right-1 sm:top-3 sm:right-3">
            <NotYet />
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-small leading-tight font-bold sm:text-reading">{title}</span>
        <span className="mt-0.5 block text-caption leading-snug text-ink-muted sm:text-body">{about}</span>
      </span>
    </span>
  );
  return to ? <CardLink to={to}>{card}</CardLink> : card;
}

/** The white container of rows under My Account and Settings. */
export const RowGroup = ({ children }) => (
  <ul className="overflow-hidden rounded-card border border-border bg-surface shadow-card">{children}</ul>
);

/** A row in it: a link with `to`, a button with `onClick`, and with neither something there is not yet. */
export function Row({ to, onClick, icon, title, about }) {
  const content = (
    <>
      <IconTile icon={icon} tile="green" size="sm" />
      <span className="flex min-w-0 flex-1 items-center gap-3 border-border py-2.5 pr-4 group-not-first:border-t">
        <span className="min-w-0 flex-1">
          <span className="block text-reading leading-tight font-bold">{title}</span>
          <span className="mt-0.5 block text-small text-ink-muted">{about}</span>
        </span>
        {to || onClick ? <Arrow /> : <NotYet />}
      </span>
    </>
  );
  const look = 'flex min-h-15 items-center gap-3 pl-4';
  const live = `${look} -outline-offset-2 transition-colors hover:bg-surface-soft`;
  return (
    <li className="group">
      {to ? (
        <Link to={to} className={live}>
          {content}
        </Link>
      ) : onClick ? (
        <button type="button" aria-haspopup="dialog" onClick={onClick} className={`${live} w-full text-left`}>
          {content}
        </button>
      ) : (
        <div className={look}>{content}</div>
      )}
    </li>
  );
}
