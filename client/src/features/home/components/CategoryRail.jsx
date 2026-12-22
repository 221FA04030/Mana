import { NavLink } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';
import { useIsShown } from '../../auth/useModules.js';
import { CATEGORIES, shownLinks } from '../homeLinks.js';

/** The categories under the header, moved sideways by the person; all of them fit from `lg`. */
export function CategoryRail() {
  const links = shownLinks(CATEGORIES, useIsShown());
  return (
    <nav aria-label="Categories">
      <ul className="no-scrollbar flex snap-x snap-proximity scroll-px-4 gap-1 overflow-x-auto overscroll-x-contain px-2 py-1 *:snap-start lg:justify-between">
        {links.map(({ label, icon, to }) => (
          <li key={label} className="shrink-0">
            <NavLink
              to={to}
              end
              className="group flex h-full w-17 flex-col items-center gap-1.5 rounded-control px-0.5 py-1.5 text-center text-surface transition-transform -outline-offset-2 active:scale-95"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-card transition-colors ${isActive ? 'bg-lime-banner text-forest' : 'bg-forest-soft text-lime-banner group-hover:bg-forest-line'}`}
                  >
                    <Icon name={icon} />
                  </span>
                  <span className={`text-caption leading-tight ${isActive ? 'font-bold' : 'font-semibold'}`}>
                    {label}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
