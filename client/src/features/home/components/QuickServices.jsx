import { Link } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { useSwitchedOff } from '../../auth/useModules.js';
import { Section } from './Section.jsx';

/** `module` is the API's name for it: a service an administrator has switched off is left out. */
const SERVICES = [
  { module: 'community', to: '/community', label: 'Community', icon: 'groups_fill' },
  { module: 'marketplace', to: '/marketplace', label: 'Buy & Sell', icon: 'shopping_bag' },
  { module: 'bikes', to: '/rentals?type=bike', label: 'Bike Rentals', icon: 'two_wheeler' },
  { module: 'cars', to: '/rentals?type=car', label: 'Car Rentals', icon: 'directions_car' },
  { module: 'houses', to: '/houses', label: 'House Rentals', icon: 'home' },
  { module: 'restaurants', to: '/restaurants', label: 'Food & Restaurants', icon: 'restaurant' },
  { module: 'events', to: '/events', label: 'Events', icon: 'event' },
  { to: '/explore', label: 'More', icon: 'grid_view' },
];

/** Two rows of four on every screen. Every category is under More. */
export function QuickServices() {
  const off = useSwitchedOff();
  return (
    <Section id="sec-services" title="Quick Services" seeAll="/explore" seeAllLabel="View All">
      <ul className="grid grid-cols-4 gap-2.5 px-4 text-center xs:gap-4 md:gap-6">
        {SERVICES.filter(({ module }) => !off.includes(module)).map(({ to, label, icon }) => (
          <li key={label} className="group">
            <Link
              to={to}
              className={`flex h-full min-h-16 flex-col items-center justify-center gap-1 px-1 py-1.5 transition max-xs:px-0 max-xs:tracking-tighter active:scale-95 md:min-h-22 ${cardClass}`}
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
