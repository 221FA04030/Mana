import { Link } from 'react-router-dom';
import { Icon } from './Icon.jsx';

export const BrandMark = () => (
  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-green text-surface">
    <Icon name="location_on" size={18} />
  </span>
);

/** The brand block as the header draws it, for pages without the header. */
export const Logo = () => (
  <Link to="/" aria-label="Mana Tenali, home" className="flex shrink-0 items-center gap-2">
    <BrandMark />
    <span className="min-w-0">
      <span className="block text-lead leading-none font-extrabold text-brand-green-deep">Mana Tenali</span>
      <span className="mt-0.5 block text-caption font-semibold text-brand-green-dark">Tenali, AP</span>
    </span>
  </Link>
);
