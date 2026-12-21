import { NavLink } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { NAV_ITEMS } from './navItems.js';

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-xl grid-cols-5">
        {NAV_ITEMS.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 -outline-offset-2 ${isActive ? 'text-brand-green' : 'text-ink-muted'}`
            }
          >
            {({ isActive }) => (
              <>
                <span className={`rounded-full px-4 py-0.5 ${isActive ? 'bg-mint-hero' : ''}`}>
                  <Icon name={isActive ? `${icon}_fill` : icon} size={22} />
                </span>
                <span className={`text-[12px] leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
