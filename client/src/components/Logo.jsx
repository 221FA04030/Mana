import { Link } from 'react-router-dom';
import { Icon } from './Icon.jsx';

export const BrandMark = () => (
  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-green text-surface">
    <Icon name="location_on" size={18} />
  </span>
);

const TONES = {
  green: ['text-brand-green-deep', 'text-brand-green-dark'],
  light: ['text-surface', 'text-mint-hero'],
};

/** The brand block as the header draws it, for pages without the header. `light` is for a dark ground. */
export const Logo = ({ tone = 'green' }) => (
  <Link
    to="/"
    aria-label="Mana Tenali, home"
    className="flex shrink-0 items-center gap-2 max-lg:min-h-control"
  >
    <BrandMark />
    <span className="min-w-0">
      <span className={`block text-lead leading-none font-extrabold ${TONES[tone][0]}`}>Mana Tenali</span>
      <span className={`mt-0.5 block text-caption font-semibold ${TONES[tone][1]}`}>Tenali, AP</span>
    </span>
  </Link>
);
