import { Link } from 'react-router-dom';
import briefcase from '../../../assets/lucide/briefcase.svg?raw';
import calendarDays from '../../../assets/lucide/calendar-days.svg?raw';
import carFront from '../../../assets/lucide/car-front.svg?raw';
import chefHat from '../../../assets/lucide/chef-hat.svg?raw';
import house from '../../../assets/lucide/house.svg?raw';
import layoutGrid from '../../../assets/lucide/layout-grid.svg?raw';
import shoppingBag from '../../../assets/lucide/shopping-bag.svg?raw';
import users from '../../../assets/lucide/users.svg?raw';
import utensils from '../../../assets/lucide/utensils.svg?raw';
import wrench from '../../../assets/lucide/wrench.svg?raw';
import { useSwitchedOff } from '../../auth/useModules.js';
import { Section } from './Section.jsx';
import { t } from '../../../i18n/t.js';

/** `modules` are the API's names for it: it is left out when an administrator has switched all of them off. */
const SERVICES = [
  {
    modules: ['community'],
    to: '/community',
    get label() {
      return t('navigation.community');
    },
    icon: users,
  },
  {
    modules: ['marketplace'],
    to: '/marketplace',
    get label() {
      return t('common.buyAndSell');
    },
    icon: shoppingBag,
  },
  {
    modules: ['bikes', 'cars'],
    to: '/rentals',
    get label() {
      return t('common.rentals');
    },
    icon: carFront,
  },
  {
    modules: ['houses'],
    to: '/houses',
    get label() {
      return t('common.houseRentals');
    },
    icon: house,
  },
  {
    modules: ['restaurants'],
    to: '/restaurants',
    get label() {
      return t('home.foodAndRestaurants');
    },
    icon: utensils,
  },
  {
    modules: ['streetfood'],
    to: '/street-food',
    get label() {
      return t('common.streetFood');
    },
    icon: chefHat,
  },
  {
    modules: ['events'],
    to: '/events',
    get label() {
      return t('common.events');
    },
    icon: calendarDays,
  },
  {
    modules: ['services'],
    to: '/services',
    get label() {
      return t('common.services');
    },
    icon: wrench,
  },
  {
    modules: ['jobs'],
    to: '/jobs',
    get label() {
      return t('common.jobs');
    },
    icon: briefcase,
  },
  {
    modules: [],
    to: '/explore',
    get label() {
      return t('common.more');
    },
    icon: layoutGrid,
  },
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
    className="h-6 w-6 shrink-0 text-brand-green lg:h-7 lg:w-7"
    dangerouslySetInnerHTML={{
      __html: svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')),
    }}
  />
);

/**
 * One row of round buttons, from Docs/quick_service_refrence_image.png: phones swipe it, wider screens show them all.
 * Each name stands under its circle. Every category is under More.
 */
export function QuickServices() {
  const off = useSwitchedOff();
  const shown = SERVICES.filter(
    ({ modules }) => !modules.length || modules.some((name) => !off.includes(name)),
  );
  return (
    <Section
      id="sec-services"
      title={t('home.quickServices')}
      seeAll="/explore"
      seeAllLabel={t('home.viewAll')}
    >
      <ul className="no-scrollbar relative flex gap-2 overflow-x-auto overscroll-x-contain px-4 pt-0.5 pb-3 text-center md:justify-between">
        {shown.map(({ to, label, icon }) => (
          <li key={label} className="shrink-0">
            <Link to={to} className="group flex w-16 flex-col items-center gap-1.5 rounded-control lg:w-22">
              <span className="flex h-13 w-13 items-center justify-center rounded-full border border-brand-green bg-mint-top shadow-card transition group-hover:bg-mint-hero group-active:scale-95 lg:h-16 lg:w-16">
                <LucideIcon svg={icon} />
              </span>
              <span className="text-micro leading-tight font-bold text-balance text-ink lg:text-small">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
