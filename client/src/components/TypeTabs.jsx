import { NavLink } from 'react-router-dom';

/** How a tab looks, for tabs that are not whole pages too. */
export const tabClass = (isActive) =>
  `rounded-full px-4 py-2 text-body font-bold transition-colors ${isActive ? 'bg-tile-green text-brand-green-dark' : 'bg-tile-gray text-ink hover:bg-border'}`;

/**
 * Switches between closely related pages: { '/bikes': 'Bikes', '/cars': 'Cars' }. `current` names the open one
 * where the addresses differ only after the question mark.
 */
export const TypeTabs = ({ label, tabs, current }) => (
  <nav aria-label={label} className="flex flex-wrap gap-2">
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
