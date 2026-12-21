import { Link } from 'react-router-dom';
import { Icon } from './Icon.jsx';

export const Logo = () => (
  <Link to="/" aria-label="Mana Tenali, home" className="flex shrink-0 items-center gap-2">
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-leaf text-brand-green-deep">
      <Icon name="location_on" size={20} />
    </span>
    <span className="font-display text-[19px] leading-none font-bold tracking-tight">Mana Tenali</span>
  </Link>
);
