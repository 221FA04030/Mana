import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { useMe } from '../features/auth/useAuth.js';
import { useUnread } from '../features/notifications/useUnread.js';
import { useVoice } from '../lib/useVoice.js';
import { Icon } from './Icon.jsx';
import { LocalityPicker } from './LocalityPicker.jsx';
import { MenuDrawer } from './MenuDrawer.jsx';
import { HEADER_ITEMS } from './navItems.js';
import { Notice } from './Notice.jsx';
import { Photo } from './Photo.jsx';

const MOST_LETTERS = 80;

function SearchForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = params.get('q') ?? '';

  const find = (words) => {
    const q = words.trim().slice(0, MOST_LETTERS);
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };
  const voice = useVoice(find);

  function submit(event) {
    event.preventDefault();
    find(new FormData(event.currentTarget).get('q'));
  }

  return (
    <form role="search" onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex h-control items-center gap-2.5 rounded-full border border-border bg-surface px-4 shadow-card focus-within:border-brand-green">
        <Icon name="search" size={20} className="text-ink-muted" />
        {/* Keyed by the address, so Back and Forward refill the box. */}
        <input
          key={current}
          name="q"
          type="search"
          enterKeyHint="search"
          maxLength={MOST_LETTERS}
          defaultValue={current}
          placeholder={voice.isListening ? 'Listening...' : 'Search businesses, food, events, rentals...'}
          aria-label="Search Tenali"
          className="w-full bg-transparent text-body text-ink text-ellipsis outline-none placeholder:text-ink-muted"
        />
        {voice.isSupported && (
          <button
            type="button"
            aria-label="Search by voice"
            aria-pressed={voice.isListening}
            onClick={voice.toggle}
            className={`-mr-4 inline-flex h-control w-control shrink-0 items-center justify-center rounded-full ${voice.isListening ? 'text-coral-red motion-safe:animate-pulse' : 'text-brand-green'}`}
          >
            <Icon name="mic" size={22} />
          </button>
        )}
      </div>
      {voice.problem && (
        <Notice tone="warning" role="status">
          {voice.problem}
        </Notice>
      )}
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
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink"
    >
      <Icon name="notifications" size={20} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 min-w-4.5 rounded-full bg-coral-red px-1 text-center text-caption leading-4.5 font-bold text-surface tabular-nums"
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
    <header className="sticky top-0 z-40 on-forest bg-forest pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-page flex-col gap-2.5 px-4 pt-2.5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <MenuDrawer />
            <LocalityPicker />
          </div>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {HEADER_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-body font-bold ${isActive ? 'bg-lime-banner text-forest' : 'text-surface hover:bg-forest-soft'}`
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
              className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-surface"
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
