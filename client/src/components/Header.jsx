import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useMe } from '../features/auth/useAuth.js';
import { useUnread } from '../features/notifications/useUnread.js';
import { Icon } from './Icon.jsx';
import { LocalityPicker } from './LocalityPicker.jsx';
import { NAV_ITEMS } from './navItems.js';
import { Photo } from './Photo.jsx';

function SearchForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = params.get('q') ?? '';

  function submit(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-3.5 shadow-xs focus-within:border-brand-green"
    >
      <Icon name="search" size={20} className="text-ink-muted" />
      {/* Keyed by the address, so Back and Forward refill the box. */}
      <input
        key={current}
        name="q"
        type="search"
        enterKeyHint="search"
        maxLength={80}
        defaultValue={current}
        placeholder="Search food, rentals, shops in Tenali..."
        aria-label="Search Tenali"
        className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-muted"
      />
    </form>
  );
}

/** The number is news not seen yet; signed-out people are asked to sign in on the page itself. */
function Bell() {
  const count = useUnread();
  return (
    <Link
      to="/notifications"
      aria-label={count ? `Notifications, ${count} new` : 'Notifications'}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-ink"
    >
      <Icon name="notifications" size={20} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 min-w-4.5 rounded-full bg-coral-red px-1 text-center text-[11px] leading-4.5 font-bold text-surface tabular-nums"
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}

export function Header() {
  const { user } = useMe();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-mint-top pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-2.5 px-4 pt-2.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <LocalityPicker />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-[13px] font-bold ${isActive ? 'bg-brand-green text-surface' : 'text-brand-green-deep hover:bg-mint-hero'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Bell />
            <Link
              to="/profile"
              aria-label="Your profile"
              className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-surface"
            >
              <Photo
                src={user?.avatarUrl}
                icon="person_fill"
                iconSize={20}
                tile="green"
                className="h-full w-full"
              />
            </Link>
          </div>
        </div>
        <SearchForm />
      </div>
    </header>
  );
}
