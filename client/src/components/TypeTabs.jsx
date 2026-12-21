import { NavLink } from 'react-router-dom';

const tab = ({ isActive }) =>
  `rounded-full px-4 py-2 text-[13px] font-bold ${isActive ? 'bg-tile-green text-brand-green-dark' : 'bg-tile-gray text-ink'}`;

/** Switches between closely related pages: { '/bikes': 'Bikes', '/cars': 'Cars' }. */
export const TypeTabs = ({ label, tabs }) => (
  <nav aria-label={label} className="flex flex-wrap gap-2">
    {Object.entries(tabs).map(([to, text]) => (
      <NavLink key={to} to={to} className={tab}>
        {text}
      </NavLink>
    ))}
  </nav>
);
