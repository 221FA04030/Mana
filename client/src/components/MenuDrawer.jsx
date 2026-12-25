import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SignOutDialog } from '../features/account/SignOutActions.jsx';
import { useMe } from '../features/auth/useAuth.js';
import { useModules } from '../features/auth/useModules.js';
import { Icon } from './Icon.jsx';
import { MtLogo } from './Logo.jsx';
import { isCurrent, menuGroups } from './navItems.js';
import { Photo } from './Photo.jsx';
import { t } from '../i18n/t.js';

const row = 'flex min-h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-body font-semibold';

/** The town's green at the top: the brand, the way out, and whose account this is. */
const Top = ({ user, onClose, children }) => (
  <div className="relative shrink-0 overflow-hidden bg-linear-to-br from-forest to-brand-green pt-[env(safe-area-inset-top)] text-on-color">
    <img
      src="/images/home/header-illustration.svg"
      alt=""
      className="pointer-events-none absolute right-0 bottom-0 h-16 opacity-20"
    />
    <div className="relative flex flex-col gap-2 p-2.5 pl-4">
      <div className="flex items-center gap-2.5">
        <MtLogo className="h-9 w-9 shrink-0" />
        <p className="min-w-0 flex-1">
          <span className="block text-lead leading-tight font-extrabold">{t('common.manatenali')}</span>
          <span className="block text-caption font-medium">{t('common.discoverConnectEngage')}</span>
        </p>
        <button
          type="button"
          aria-label={t('navigation.closeMenu')}
          onClick={onClose}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-forest-mid"
        >
          <Icon name="close" size={22} />
        </button>
      </div>
      {user && children}
    </div>
  </div>
);

/**
 * The header's menu. Being open is a step in the history, so the phone's Back button closes it and stays on the
 * page. A page chosen here takes that step's place, so Back from there leads to the page the menu was opened on.
 */
export function MenuDrawer() {
  const drawer = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useMe();
  const groups = menuGroups(useModules());
  const [isLeaving, setLeaving] = useState(false);
  const isOpen = Boolean(location.state?.isMenuOpen);
  const here = location.pathname + location.search;

  useEffect(() => {
    if (isOpen && !drawer.current.open) drawer.current.showModal();
    if (!isOpen && drawer.current.open) drawer.current.close();
  }, [isOpen]);

  const goHome = () => {
    setLeaving(false);
    navigate('/', { replace: true });
  };

  const open = () => navigate(here, { state: { isMenuOpen: true } });
  const close = () => navigate(-1);
  /** The page already on show needs no second visit. */
  const choose = (to) => (event) => {
    if (to !== here) return;
    event.preventDefault();
    close();
  };

  return (
    <>
      <button
        type="button"
        aria-label={t('navigation.menu')}
        aria-haspopup="dialog"
        onClick={open}
        className="-ml-2.5 inline-flex h-control w-control shrink-0 items-center justify-center rounded-full text-brand-green-deep hover:bg-mint-hero"
      >
        <Icon name="menu" size={26} />
      </button>
      <dialog
        ref={drawer}
        aria-label={t('navigation.menu')}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={() => isOpen && close()} // the browser closed it by itself
        onClick={(event) => event.target === drawer.current && close()}
        className="m-0 h-dvh max-h-none w-[clamp(13.5rem,60vw,17rem)] flex-col overflow-hidden bg-surface p-0 text-ink backdrop:bg-scrim/50 open:flex motion-safe:transition-transform motion-safe:duration-200 motion-safe:starting:open:-translate-x-full"
      >
        {isOpen && (
          <>
            <Top user={user} onClose={close}>
              <Link
                to="/profile"
                replace
                onClick={choose('/profile')}
                className="flex items-center gap-2.5 rounded-control bg-forest-mid px-2 py-1.5 hover:bg-forest-soft"
              >
                <Photo
                  src={user?.avatarUrl}
                  icon="person_fill"
                  iconSize={22}
                  tile="green"
                  className="h-9 w-9 rounded-full"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body font-bold">{user?.name}</span>
                  <span className="block text-caption font-medium">{t('navigation.viewProfile')}</span>
                </span>
                <Icon name="chevron_right" size={20} />
              </Link>
            </Top>
            <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain px-2">
              {groups.map(({ title, items }) => (
                <nav key={title} aria-label={title} className="py-1.5">
                  <p className="px-2.5 pb-0.5 text-caption font-bold text-brand-green-dark">{title}</p>
                  <ul>
                    {items.map((item) => {
                      const { to, label, icon } = item;
                      const isOn = isCurrent(item, location);
                      return (
                        <li key={to}>
                          <Link
                            to={to}
                            replace
                            onClick={choose(to)}
                            aria-current={isOn ? 'page' : undefined}
                            className={`${row} ${isOn ? 'bg-tile-green font-bold text-brand-green-dark' : 'hover:bg-surface-soft'}`}
                          >
                            <Icon name={icon} size={20} className="text-brand-green" />
                            {label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              ))}
            </div>
            {user && (
              <div className="shrink-0 border-t border-border pb-[env(safe-area-inset-bottom)]">
                <div className="px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setLeaving(true)}
                    className={`${row} text-coral-deep hover:bg-tile-red`}
                  >
                    <Icon name="logout" size={20} />
                    {t('navigation.logOut')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </dialog>
      {isLeaving && <SignOutDialog way="here" onClose={() => setLeaving(false)} onDone={goHome} />}
    </>
  );
}
