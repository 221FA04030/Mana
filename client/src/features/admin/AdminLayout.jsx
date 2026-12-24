import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { inputClass } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { BrandMark, Logo } from '../../components/Logo.jsx';
import { Photo } from '../../components/Photo.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { isStaff } from '../../lib/access.js';
import { useMe, useSignOut } from '../auth/useAuth.js';
import { itemFor, mayOpen, NAV } from './nav.js';
import { ConfirmProvider, useAdmin } from './useAdmin.jsx';
import { fromServer, t } from '../../i18n/t.js';

const SLIM = 'mana-admin-slim-menu';
const onForest = 'focus-visible:outline-mint-hero';

/** What waits for this person, asked for again now and then while the page is open. */
export const useWaiting = () => useAdmin('/summary', {}, { refetchInterval: 120_000 }).data?.data ?? {};

function Menu({ isSlim, waiting }) {
  const { user } = useMe();
  return (
    <div className="flex flex-col gap-4">
      {NAV.map(({ title, items }) => {
        const mine = items.filter((item) => mayOpen(user, item));
        if (!mine.length) return null;
        return (
          <div key={title}>
            <p className={isSlim ? 'sr-only' : 'px-3 pb-1 text-caption font-bold text-mint-hero'}>{title}</p>
            <ul className="flex flex-col gap-0.5">
              {mine.map(({ to, label, icon, isExact, count }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={isExact}
                    title={isSlim ? label : undefined}
                    className={({ isActive }) =>
                      `flex min-h-10 items-center gap-2.5 rounded-control px-3 text-body font-semibold transition-colors ${onForest} ${isSlim ? 'justify-center' : ''} ${isActive ? 'bg-forest-soft text-on-color' : 'text-mint-top hover:bg-forest-mid'}`
                    }
                  >
                    <Icon name={icon} size={20} />
                    <span className={isSlim ? 'sr-only' : 'min-w-0 flex-1 truncate'}>{label}</span>
                    {waiting[count] > 0 && (
                      <span
                        className={`rounded-full bg-lime-banner px-1.5 text-caption font-bold text-on-lime tabular-nums ${isSlim ? 'sr-only' : ''}`}
                      >
                        {waiting[count]}
                        <span className="sr-only"> {t('admin.waiting')}</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

/** The menu on phones and tablets: slides in over the page and closes when a page is chosen. */
function Drawer({ waiting }) {
  const drawer = useRef(null);
  const { key } = useLocation();
  useEffect(() => {
    if (drawer.current.open) drawer.current.close();
  }, [key]);
  return (
    <>
      <button
        type="button"
        aria-label={t('navigation.menu')}
        aria-haspopup="dialog"
        onClick={() => drawer.current.showModal()}
        className="-ml-2 inline-flex h-control w-control shrink-0 items-center justify-center rounded-full text-brand-green-deep hover:bg-tile-green lg:hidden"
      >
        <Icon name="menu" size={26} />
      </button>
      <dialog
        ref={drawer}
        aria-label={t('navigation.menu')}
        onClick={(event) => event.target === drawer.current && drawer.current.close()}
        className="m-0 h-dvh max-h-none w-[min(18rem,85vw)] overscroll-contain bg-forest p-0 text-on-color backdrop:bg-scrim/50 motion-safe:transition-transform motion-safe:duration-200 motion-safe:starting:open:-translate-x-full"
      >
        <nav
          aria-label={t('admin.admin')}
          className="mt-[env(safe-area-inset-top)] mb-[env(safe-area-inset-bottom)] flex flex-col gap-3 p-3"
        >
          <div className="flex items-center justify-between pl-2">
            <Logo tone="light" />
            <button
              type="button"
              aria-label={t('navigation.closeMenu')}
              onClick={() => drawer.current.close()}
              className={`inline-flex h-control w-control items-center justify-center rounded-full hover:bg-forest-mid ${onForest}`}
            >
              <Icon name="close" size={20} />
            </button>
          </div>
          <Menu waiting={waiting} />
        </nav>
      </dialog>
    </>
  );
}

function Search({ className }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const current = pathname === '/admin/search' ? (params.get('q') ?? '') : '';
  function onSubmit(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    if (q.length > 1) navigate(`/admin/search?q=${encodeURIComponent(q)}`);
  }
  return (
    <form
      role="search"
      aria-label={t('admin.everything')}
      onSubmit={onSubmit}
      className={`relative ${className}`}
    >
      <input
        key={current}
        name="q"
        type="search"
        enterKeyHint="search"
        maxLength={80}
        defaultValue={current}
        aria-label={t('admin.searchTheAdmin')}
        placeholder={t('admin.searchPeopleAndContent')}
        className={`${inputClass} pl-10`}
      />
      <Icon name="search" size={20} className="pointer-events-none absolute top-3 left-3 text-ink-muted" />
    </form>
  );
}

/** Who is signed in, with their role, and the ways out. Closes on a choice, Escape or a press elsewhere. */
function ProfileMenu() {
  const { user } = useMe();
  const signOut = useSignOut('/auth/logout');
  const menu = useRef(null);
  const { key } = useLocation();
  useEffect(() => {
    menu.current.open = false;
  }, [key]);
  useEffect(() => {
    const close = (event) => {
      const isInside = event.type === 'pointerdown' && menu.current?.contains(event.target);
      if (menu.current && !isInside && (event.type !== 'keydown' || event.key === 'Escape'))
        menu.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  const row =
    'flex min-h-10 w-full items-center gap-2.5 rounded-control px-3 text-body font-semibold hover:bg-surface-soft';
  return (
    <details ref={menu} className="relative">
      <summary
        aria-label={t('common.yourAccount')}
        className="flex cursor-pointer list-none items-center gap-2 rounded-full p-0.5 hover:bg-surface-soft [&::-webkit-details-marker]:hidden"
      >
        <Photo
          src={user.avatarUrl}
          icon="person_fill"
          iconSize={20}
          tile="green"
          className="h-10 w-10 rounded-full"
        />
        <span className="hidden max-w-36 pr-2 text-left xl:block">
          <span className="block truncate text-body leading-tight font-bold">{user.name}</span>
          <span className="block truncate text-caption text-ink-muted">{fromServer(user.roleName)}</span>
        </span>
      </summary>
      <div className="absolute right-0 z-50 mt-1 w-56 rounded-card border border-border bg-surface p-1.5 shadow-float">
        <p className="px-3 py-2 xl:hidden">
          <span className="block truncate text-body font-bold">{user.name}</span>
          <span className="block truncate text-small text-ink-muted">{fromServer(user.roleName)}</span>
        </p>
        <Link to="/admin/profile" className={row}>
          <Icon name="person" size={20} /> {t('admin.adminProfile')}
        </Link>
        <Link to="/" className={row}>
          <Icon name="home" size={20} /> {t('admin.backToManaTenali')}
        </Link>
        <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate()} className={row}>
          <Icon name="logout" size={20} /> {t('common.signOut')}
        </button>
      </div>
    </details>
  );
}

function Bell({ waiting }) {
  const count = (waiting.waiting ?? 0) + (waiting.reports ?? 0);
  return (
    <Link
      to="/admin/notifications"
      aria-label={count ? t('admin.notificationsCountWaiting', { count }) : t('navigation.notifications')}
      className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface hover:bg-surface-soft"
    >
      <Icon name="notifications" size={20} />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-1 min-w-4.5 rounded-full bg-coral-red px-1 text-center text-caption leading-4.5 font-bold text-on-color tabular-nums"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

/** Admin, then the section, then where in it. The last one is this page, so it is not a link. */
function Breadcrumbs() {
  const { pathname } = useLocation();
  const item = itemFor(pathname);
  if (!item || item.isExact) return null;
  const isInside = pathname !== item.to;
  const last = pathname.endsWith('/new')
    ? t('common.new')
    : pathname.endsWith('/edit')
      ? t('admin.edit')
      : t('common.details');
  const link = 'font-semibold text-ink-muted hover:underline';
  return (
    <nav aria-label={t('admin.youAreHere')}>
      <ol className="flex flex-wrap items-center gap-1 text-small text-ink-muted">
        <li className="flex items-center gap-1">
          <Link to="/admin" className={link}>
            {t('admin.dashboard')}
          </Link>
          <Icon name="chevron_right" size={16} />
        </li>
        <li aria-current={isInside ? undefined : 'page'} className="flex items-center gap-1">
          {isInside ? (
            <>
              <Link to={item.to} className={link}>
                {item.label}
              </Link>
              <Icon name="chevron_right" size={16} />
            </>
          ) : (
            <span className="font-bold text-ink">{item.label}</span>
          )}
        </li>
        {isInside && (
          <li aria-current="page" className="font-bold text-ink">
            {last}
          </li>
        )}
      </ol>
    </nav>
  );
}

const NotAllowed = ({ title, children }) => (
  <div className="mx-auto w-full max-w-narrow px-4 pt-16">
    <StateCard
      isPage
      role="alert"
      icon="lock"
      title={title}
      action={<Button to="/">{t('common.goToHome')}</Button>}
    >
      {children}
    </StateCard>
  </div>
);

function readSlim() {
  try {
    return localStorage.getItem(SLIM) === 'yes';
  } catch {
    return false; // storage can be switched off
  }
}

function Frame() {
  const { user } = useMe();
  const { pathname } = useLocation();
  const waiting = useWaiting();
  const [isSlim, setSlim] = useState(readSlim);
  const item = itemFor(pathname);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  function toggle() {
    setSlim(!isSlim);
    try {
      localStorage.setItem(SLIM, isSlim ? 'no' : 'yes');
    } catch {
      // it is only not remembered
    }
  }

  return (
    <div className="flex min-h-dvh bg-surface-soft dark:bg-page">
      <a
        href="#main"
        className="sr-only z-60 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('navigation.skipToContent')}
      </a>
      <nav
        aria-label={t('admin.admin')}
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-forest text-on-color transition-all lg:flex ${isSlim ? 'w-sidebar-slim' : 'w-sidebar'}`}
      >
        <div className={`flex h-16 shrink-0 items-center ${isSlim ? 'justify-center' : 'px-4'}`}>
          {isSlim ? (
            <Link to="/" aria-label={t('common.manatenaliHome')} className={onForest}>
              <BrandMark />
            </Link>
          ) : (
            <Logo tone="light" />
          )}
        </div>
        <div className="no-scrollbar flex-1 overflow-y-auto px-2 pb-3">
          <Menu isSlim={isSlim} waiting={waiting} />
        </div>
        <button
          type="button"
          aria-expanded={!isSlim}
          onClick={toggle}
          className={`flex h-12 shrink-0 items-center gap-2.5 border-t border-forest-soft px-5 text-small font-semibold text-mint-top hover:bg-forest-mid ${onForest}`}
        >
          <Icon name={isSlim ? 'left_panel_open' : 'left_panel_close'} size={20} />
          <span className={isSlim ? 'sr-only' : ''}>
            {isSlim ? t('admin.openTheMenu') : t('admin.makeTheMenuSmall')}
          </span>
        </button>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
          <div className="flex min-h-16 items-center gap-2 px-4 lg:px-6">
            <Drawer waiting={waiting} />
            <p className="min-w-0 flex-1 truncate text-lead font-extrabold text-brand-green-deep md:hidden">
              {item?.label ?? t('admin.admin')}
            </p>
            <Search className="hidden w-full max-w-narrow md:block" />
            <span className="ml-auto flex items-center gap-2">
              <Button
                to="/admin/search"
                variant="quiet"
                aria-label={t('admin.searchTheAdmin')}
                className="h-10 w-10 md:hidden"
              >
                <Icon name="search" size={20} />
              </Button>
              <Bell waiting={waiting} />
              <ProfileMenu />
            </span>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          <div className="mx-auto flex w-full max-w-admin flex-col gap-4 px-4 py-4 pb-12 lg:px-6">
            <SampleNotice />
            <Breadcrumbs />
            {item && !mayOpen(user, item) ? (
              <NotAllowed title={t('admin.yourRoleDoesntIncludeThis')}>
                {t('admin.askASuperAdminIf')}
              </NotAllowed>
            ) : (
              <Suspense fallback={<Skeleton className="h-72" />}>
                <Outlet />
              </Suspense>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

/** The admin's frame. Members who are not staff see that this is not for them; the API gives them nothing either. */
export function AdminLayout() {
  const { user } = useMe();
  if (!isStaff(user)) {
    return (
      <NotAllowed title={t('admin.thisPageIsForAdministrators')}>
        {t('admin.yourAccountDoesntHaveAdmin')}
      </NotAllowed>
    );
  }
  return (
    <ConfirmProvider>
      <Frame />
    </ConfirmProvider>
  );
}
