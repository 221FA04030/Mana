import { Link } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';
import { useSwitchedOff } from '../../auth/useModules.js';
import { Section } from './Section.jsx';

/** `modules` are the API's names for it: it is left out when an administrator has switched all of them off. */
const SERVICES = [
  { modules: ['community'], to: '/community', label: 'Community', icon: 'groups_fill' },
  { modules: ['marketplace'], to: '/marketplace', label: 'Buy & Sell', icon: 'shopping_bag' },
  { modules: ['bikes', 'cars'], to: '/rentals', label: 'Rentals', icon: 'car_rental' },
  { modules: ['houses'], to: '/houses', label: 'House Rentals', icon: 'home' },
  { modules: ['restaurants'], to: '/restaurants', label: 'Food & Restaurants', icon: 'restaurant' },
  { modules: ['events'], to: '/events', label: 'Events', icon: 'event' },
  { modules: ['services'], to: '/services', label: 'Services', icon: 'handyman' },
  { modules: [], to: '/explore', label: 'More', icon: 'grid_view' },
];
const COLUMNS = 4;

/** One panel, two rows of four on every screen, with thin lines between. Every category is under More. */
export function QuickServices() {
  const off = useSwitchedOff();
  const shown = SERVICES.filter(
    ({ modules }) => !modules.length || modules.some((name) => !off.includes(name)),
  );
  return (
    <Section id="sec-services" title="Quick Services" seeAll="/explore" seeAllLabel="View All">
      <ul className="mx-4 grid grid-cols-4 overflow-hidden rounded-card border border-leaf-fresh/30 bg-mint-top text-center">
        {shown.map(({ to, label, icon }, i) => (
          <li
            key={label}
            className={`border-leaf-fresh/20 ${i % COLUMNS < COLUMNS - 1 ? 'border-r' : ''} ${i >= COLUMNS ? 'border-t' : ''}`}
          >
            <Link
              to={to}
              className="flex h-full min-h-16 flex-col items-center justify-center gap-1 px-1 py-1.5 -outline-offset-2 transition-colors hover:bg-surface active:bg-surface md:min-h-20"
            >
              <Icon name={icon} size={24} className="text-brand-green" />
              <span className="flex min-h-6 items-center text-micro leading-tight font-semibold text-balance text-ink md:text-body">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
