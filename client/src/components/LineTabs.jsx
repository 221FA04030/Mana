import { NavLink } from 'react-router-dom';

/** Switches between closely related pages, the open one underlined: { '/events': 'Events', '/offers': 'Offers' }. */
export const LineTabs = ({ label, tabs }) => (
  <nav aria-label={label} className="flex border-b border-border">
    {Object.entries(tabs).map(([to, text]) => (
      <NavLink
        key={to}
        to={to}
        className={({ isActive }) =>
          `-mb-px inline-flex h-control flex-auto items-center justify-center border-b-2 px-1 text-small font-bold whitespace-nowrap transition-colors sm:text-body ${isActive ? 'border-brand-green text-brand-green' : 'border-transparent text-ink hover:text-brand-green'}`
        }
      >
        {text}
      </NavLink>
    ))}
  </nav>
);
