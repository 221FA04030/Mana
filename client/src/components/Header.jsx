import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useMe } from '../features/auth/useAuth.js';
import { useUnread } from '../features/notifications/useUnread.js';
import { Icon } from './Icon.jsx';
import { LocalityPicker } from './LocalityPicker.jsx';
import { Logo } from './Logo.jsx';
import { NAV_ITEMS } from './navItems.js';
import { Photo } from './Photo.jsx';
import { SearchForm } from './SearchForm.jsx';

const iconButton = 'relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full';
const PROFILE = '/profile';

/** The number is news not seen yet; signed-out people are asked to sign in on the page itself. */
function Bell() {
  const count = useUnread();
  return (
    <Link
      to="/notifications"
      aria-label={count ? `Notifications, ${count} new` : 'Notifications'}
      className={iconButton}
    >
      <Icon name="notifications" size={23} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-0.5 min-w-4.5 rounded-full bg-coral-red px-1 text-center text-[11px] leading-4.5 font-bold text-surface tabular-nums"
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}

/** Large screens only: on phones the bottom bar has Profile. */
function Account() {
  const { user } = useMe();
  return (
    <Link to={PROFILE} aria-label="Your profile" className="hidden rounded-full lg:block">
      <Photo
        src={user?.avatarUrl}
        icon="person_fill"
        iconSize={22}
        tile="green"
        className="h-10 w-10 rounded-full"
      />
    </Link>
  );
}

/** At the top of Home the header lies over the hero photo; once that scrolls away it turns solid. */
function useIsOverHero(isHome) {
  const [isScrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!isHome) return undefined;
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [isHome]);
  return isHome && !isScrolled;
}

function focusHeroSearch() {
  document.getElementById('hero-search').focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}

export function Header() {
  const isHome = useLocation().pathname === '/';
  const isOverHero = useIsOverHero(isHome);
  const look = isOverHero
    ? 'border-transparent text-surface'
    : 'border-border bg-surface text-brand-green-deep';
  return (
    <header className={`sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)] transition-colors ${look}`}>
      <div className="wrap flex h-14 items-center gap-3 lg:h-16 lg:gap-5">
        <Logo />
        <LocalityPicker />
        <nav aria-label="Main" className="ml-auto hidden items-center gap-6 lg:flex">
          {NAV_ITEMS.filter(({ to }) => to !== PROFILE).map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `border-b-2 py-2 text-[14px] font-semibold ${isActive ? 'border-leaf' : 'border-transparent hover:border-current'}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        {!isHome && <SearchForm className="hidden w-64 lg:flex" />}
        <div className="ml-auto flex shrink-0 items-center lg:ml-0 lg:gap-2">
          {isHome && !isOverHero && (
            <button type="button" aria-label="Go to search" onClick={focusHeroSearch} className={iconButton}>
              <Icon name="search" size={23} />
            </button>
          )}
          <Bell />
          <Account />
        </div>
      </div>
      {!isHome && (
        <div className="wrap pb-2.5 lg:hidden">
          <SearchForm />
        </div>
      )}
    </header>
  );
}
