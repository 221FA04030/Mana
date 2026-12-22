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
      <ul className="grid grid-cols-4 gap-2 px-4 text-center xs:gap-2.5 md:gap-4">
        {SERVICES.filter(({ module }) => !off.includes(module)).map(({ to, label, icon }) => (
          <li key={label} className="group">
            <Link
              to={to}
              className={`flex h-full min-h-20 flex-col items-center justify-center gap-1.5 px-1 py-2 transition max-xs:px-0 max-xs:tracking-tighter active:scale-95 md:min-h-28 ${cardClass}`}
            >
              <Icon name={icon} size={30} className="text-brand-green" />
              <span className="flex min-h-7 items-center text-caption leading-tight font-semibold text-balance text-ink md:text-reading">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
