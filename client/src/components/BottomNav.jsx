import { Link, NavLink } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { BAR_AFTER, BAR_BEFORE, CREATE } from './navItems.js';
import { t } from '../i18n/t.js';

const Destination = ({ to, label, icon, isSection = false }) => (
  <NavLink
    to={to}
    end={!isSection}
    className={({ isActive }) =>
      `flex h-14 min-w-0 flex-1 flex-col max-xs:flex-auto items-center justify-center gap-0.5 rounded-full transition active:scale-95 ${isActive ? 'bg-brand-green text-on-color' : 'text-ink-muted hover:text-ink'}`
    }
  >
    {({ isActive }) => (
      <>
        <Icon name={isActive ? `${icon}_fill` : icon} size={22} />
        <span className={`text-caption leading-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
          {label}
        </span>
      </>
    )}
  </NavLink>
);

/**
 * The floating bar on phones and tablets, and on wide screens where no shared header has the navigation
 * (`isOnDesktop`). Taps beside it reach the page underneath.
 */
export function BottomNav({ isOnDesktop }) {
  return (
    <nav
      aria-label={t('navigation.main')}
      className={`pointer-events-none fixed inset-x-0 bottom-[env(safe-area-inset-bottom)] z-50 px-2 pb-3 xs:px-3 ${isOnDesktop ? '' : 'lg:hidden'}`}
    >
      <div className="pointer-events-auto mx-auto flex max-w-narrow items-center rounded-full border border-border bg-surface p-1.5 shadow-float">
        {BAR_BEFORE.map((item) => (
          <Destination key={item.to} {...item} />
        ))}
        <Link
          to={CREATE.to}
          aria-label={CREATE.label}
          className="mx-0.5 inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-green text-on-color shadow-float transition hover:bg-brand-green-dark active:scale-95 xs:mx-2"
        >
          <Icon name={CREATE.icon} size={30} />
        </Link>
        {BAR_AFTER.map((item) => (
          <Destination key={item.to} {...item} />
        ))}
      </div>
    </nav>
  );
}
