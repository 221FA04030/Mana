import { NavLink } from 'react-router-dom';

/** How a tab looks, for tabs that are not whole pages too. */
export const tabClass = (isActive) =>
  `inline-flex min-h-10 items-center justify-center rounded-full px-3 text-body sm:px-4 font-bold transition-colors ${isActive ? 'bg-brand-green text-on-color' : 'text-ink hover:bg-tile-green'}`;

/**
 * Switches between closely related pages: { '/bikes': 'Bikes', '/cars': 'Cars' }. `current` names the open one
 * where the addresses differ only after the question mark.
 */
export const TypeTabs = ({ label, tabs, current }) => (
  <nav
    aria-label={label}
    className="flex w-fit max-w-full flex-wrap gap-1 rounded-panel border border-border bg-surface p-1 shadow-card"
  >
    {Object.entries(tabs).map(([to, text]) => (
      <NavLink
        key={to}
        to={to}
        aria-current={current && current !== to ? 'false' : 'page'}
        className={({ isActive }) => tabClass(current ? current === to : isActive)}
      >
        {text}
      </NavLink>
    ))}
  </nav>
);
