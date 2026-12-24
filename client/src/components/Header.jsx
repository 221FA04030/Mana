import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useMe } from '../features/auth/useAuth.js';
import { useSwitchedOff } from '../features/auth/useModules.js';
import { useUnread } from '../features/notifications/useUnread.js';
import { useVoice } from '../lib/useVoice.js';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { LocalityPicker } from './LocalityPicker.jsx';
import { MenuDrawer } from './MenuDrawer.jsx';
import { HEADER_ITEMS } from './navItems.js';
import { Notice } from './Notice.jsx';
import { Photo } from './Photo.jsx';
import { t } from '../i18n/t.js';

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
    <form role="search" onSubmit={submit} className="flex min-w-0 flex-1 flex-col gap-2">
      <div className="flex h-control items-center gap-2.5 rounded-full border border-mint-hero bg-surface px-4 shadow-card focus-within:border-brand-green">
        <Icon name="search" size={22} className="text-brand-green" />
        {/* Keyed by the address, so Back and Forward refill the box. */}
        <input
          key={current}
          name="q"
          type="search"
          enterKeyHint="search"
          maxLength={MOST_LETTERS}
          defaultValue={current}
          placeholder={voice.isListening ? t('common.listening') : t('common.searchForFoodShopsRentals')}
          aria-label={t('navigation.searchTenali')}
          className="w-full bg-transparent text-body text-ink text-ellipsis outline-none placeholder:text-small placeholder:text-ink-muted sm:placeholder:text-body"
        />
        {voice.isSupported && (
          <button
            type="button"
            aria-label={t('common.searchByVoice')}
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
      aria-label={count ? t('common.notificationsCountNew', { count }) : t('navigation.notifications')}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface text-brand-green-dark shadow-card"
    >
      <Icon name="notifications" size={20} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 min-w-4.5 rounded-full bg-coral-red px-1 text-center text-caption leading-4.5 font-bold text-on-color tabular-nums"
        >
          {count > 9 ? '9+' : count}
        </span>
      )}
    </Link>
  );
}

/** Leaves and a pale landmark behind the header's first row. Decoration only. */
const Artwork = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
    <img
      src="/images/home/leaves-decoration.svg"
      alt=""
      className="absolute -top-10 left-0 w-28 lg:-top-9 lg:w-44"
    />
    <div className="relative mx-auto h-full max-w-page">
      <img
        src="/images/home/header-illustration.svg"
        alt=""
        className="absolute top-4 right-12 h-14 md:right-24 opacity-50 lg:right-28"
      />
    </div>
  </div>
);

export function Header() {
  const { user } = useMe();
  const isHome = useLocation().pathname === '/';
  const hasEvents = !useSwitchedOff().includes('events');
  return (
    <header className="sticky top-0 z-40 bg-linear-to-b from-mint-top to-page pt-[env(safe-area-inset-top)]">
      <Artwork />
      <div className="relative mx-auto flex max-w-page flex-col gap-2.5 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <MenuDrawer />
            <LocalityPicker />
          </div>
          <nav aria-label={t('navigation.main')} className="hidden items-center gap-1 lg:flex">
            {HEADER_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-body font-bold ${isActive ? 'bg-brand-green text-on-color' : 'text-brand-green-deep hover:bg-mint-hero'}`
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
              aria-label={t('navigation.yourProfile')}
              className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-surface bg-surface shadow-card"
            >
              <Photo
                src={user?.avatarUrl}
                icon="person_fill"
                iconSize={20}
                tile="plain"
                className="h-full w-full"
              />
            </Link>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <SearchForm />
          {isHome && hasEvents && (
            <Button to="/events/new" size="lg" className="shrink-0 whitespace-nowrap shadow-card">
              <Icon name="calendar_month" size={20} />
              {t('common.addEvent')}
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
