import { Link } from 'react-router-dom';
import calendarDays from '../../../assets/lucide/calendar-days.svg?raw';
import carFront from '../../../assets/lucide/car-front.svg?raw';
import house from '../../../assets/lucide/house.svg?raw';
import layoutGrid from '../../../assets/lucide/layout-grid.svg?raw';
import shoppingBag from '../../../assets/lucide/shopping-bag.svg?raw';
import users from '../../../assets/lucide/users.svg?raw';
import utensils from '../../../assets/lucide/utensils.svg?raw';
import wrench from '../../../assets/lucide/wrench.svg?raw';
import { useSwitchedOff } from '../../auth/useModules.js';
import { Section } from './Section.jsx';

/** `modules` are the API's names for it: it is left out when an administrator has switched all of them off. */
const SERVICES = [
  { modules: ['community'], to: '/community', label: 'Community', icon: users },
  { modules: ['marketplace'], to: '/marketplace', label: 'Buy & Sell', icon: shoppingBag },
  { modules: ['bikes', 'cars'], to: '/rentals', label: 'Rentals', icon: carFront },
  { modules: ['houses'], to: '/houses', label: 'House Rentals', icon: house },
  { modules: ['restaurants'], to: '/restaurants', label: 'Food & Restaurants', icon: utensils },
  { modules: ['events'], to: '/events', label: 'Events', icon: calendarDays },
  { modules: ['services'], to: '/services', label: 'Services', icon: wrench },
  { modules: [], to: '/explore', label: 'More', icon: layoutGrid },
];

/** A Lucide icon, drawn from its file. Decorative: the label beside it names the link. */
const LucideIcon = ({ svg }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-6 w-6 shrink-0 text-brand-green md:h-7 md:w-7"
    dangerouslySetInnerHTML={{
      __html: svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')),
    }}
  />
);

/**
 * One panel of eight tiles, two rows of four on every screen. Every label has room for two lines, so a long one
 * never moves the icon above it. Every category is under More.
 */
export function QuickServices() {
  const off = useSwitchedOff();
  const shown = SERVICES.filter(
    ({ modules }) => !modules.length || modules.some((name) => !off.includes(name)),
  );
  return (
    <Section id="sec-services" title="Quick Services" seeAll="/explore" seeAllLabel="View All">
      <ul className="mx-4 grid grid-cols-4 gap-2 rounded-card border border-leaf-fresh/30 bg-mint-top p-2 text-center md:gap-3 md:p-3">
        {shown.map(({ to, label, icon }) => (
          <li key={label}>
            <Link
              to={to}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-control border border-border bg-surface px-0.5 pt-1 shadow-card md:pt-0 transition hover:border-border-strong active:scale-95 max-xs:tracking-tighter md:aspect-auto md:min-h-22"
            >
              <LucideIcon svg={icon} />
              <span className="flex h-6 items-start justify-center text-micro leading-tight font-semibold text-balance text-ink md:h-auto md:text-body">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
