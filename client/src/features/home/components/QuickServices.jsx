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
    className="h-5 w-5 shrink-0 text-brand-green lg:h-6 lg:w-6"
    dangerouslySetInnerHTML={{
      __html: svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')),
    }}
  />
);

/**
 * One row of round buttons, from Docs/quick_service_refrence_image.png: phones swipe it, wider screens show them all.
 * Every label has room for two lines, so a long one never moves the icon above it. Every category is under More.
 */
export function QuickServices() {
  const off = useSwitchedOff();
  const shown = SERVICES.filter(
    ({ modules }) => !modules.length || modules.some((name) => !off.includes(name)),
  );
  return (
    <Section id="sec-services" title="Quick Services" seeAll="/explore" seeAllLabel="View All">
      <ul className="no-scrollbar relative flex gap-2 overflow-x-auto overscroll-x-contain px-4 pt-0.5 pb-3 text-center md:justify-between">
        {shown.map(({ to, label, icon }) => (
          <li key={label} className="shrink-0">
            <Link
              to={to}
              className="flex h-17 w-17 flex-col items-center justify-center gap-0.5 rounded-full border border-brand-green bg-mint-top px-1.5 shadow-card transition hover:bg-mint-hero active:scale-95 lg:h-20 lg:w-20"
            >
              <LucideIcon svg={icon} />
              <span className="flex h-5 items-start justify-center text-micro leading-none font-bold tracking-tighter text-balance text-ink lg:h-6 lg:leading-tight lg:tracking-normal">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
