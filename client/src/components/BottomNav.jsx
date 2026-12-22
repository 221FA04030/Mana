import { NavLink } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { NAV_ITEMS } from './navItems.js';

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-page grid-cols-5 items-center px-2">
        {NAV_ITEMS.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `relative flex h-full flex-col items-center justify-center gap-0.5 ${isActive ? 'text-brand-green' : 'text-ink-muted hover:text-ink'}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-brand-green"
                  />
                )}
                <Icon name={isActive ? `${icon}_fill` : icon} size={21} />
                <span className={`text-caption ${isActive ? 'font-bold' : 'font-medium'}`}>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
