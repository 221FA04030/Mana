import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useModules } from '../features/auth/useModules.js';
import { SectionHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { ACTIVITY } from './navItems.js';

const groupsFor = (modules) => [
  { title: 'All categories', items: modules.map(({ path, label, icon }) => ({ to: path, label, icon })) },
  {
    title: 'You and Mana Tenali',
    items: [ACTIVITY, { to: '/photo-credits', label: 'Photo credits', icon: 'photo_camera' }],
  },
];

/** The header's menu: every category, and the pages the floating bar has no room for. */
export function MenuDrawer() {
  const drawer = useRef(null);
  const groups = groupsFor(useModules());
  const { key } = useLocation();
  useEffect(() => {
    if (drawer.current.open) drawer.current.close(); // a page was chosen, or Back was pressed
  }, [key]);

  return (
    <>
      <button
        type="button"
        aria-label="Menu"
        aria-haspopup="dialog"
        onClick={() => drawer.current.showModal()}
        className="-ml-2.5 inline-flex h-control w-control shrink-0 items-center justify-center rounded-full text-brand-green-deep hover:bg-mint-hero"
      >
        <Icon name="menu" size={26} />
      </button>
      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => e.target === drawer.current && drawer.current.close()}
        className="m-0 h-dvh max-h-none w-[min(19rem,85vw)] overscroll-contain bg-surface p-0 text-ink backdrop:bg-ink/40 motion-safe:transition-transform motion-safe:duration-200 motion-safe:starting:open:-translate-x-full"
      >
        <div className="mt-[env(safe-area-inset-top)] mb-[env(safe-area-inset-bottom)] flex flex-col gap-4 p-3">
          {groups.map(({ title, items }, i) => (
            <nav key={title} aria-label={title}>
              <div className="flex min-h-control items-center justify-between pl-3">
                <SectionHeading>{title}</SectionHeading>
                {i === 0 && (
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => drawer.current.close()}
                    className="inline-flex h-control w-control items-center justify-center rounded-full hover:bg-surface-soft"
                  >
                    <Icon name="close" size={20} />
                  </button>
                )}
              </div>
              <ul>
                {items.map(({ to, label, icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end
                      className={({ isActive }) =>
                        `flex min-h-control items-center gap-3 rounded-control px-3 text-reading font-semibold ${isActive ? 'bg-tile-green text-brand-green-dark' : 'hover:bg-surface-soft'}`
                      }
                    >
                      <Icon name={icon} size={20} className="text-brand-green" />
                      {label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </dialog>
    </>
  );
}
