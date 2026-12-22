import { Icon } from './Icon.jsx';

/** Stands where a card's photo would be when nobody added one: plainly a sign, not a picture of the thing. */
export const NoPhoto = ({ icon, className = '' }) => (
  <span
    aria-hidden="true"
    className={`flex items-center justify-center bg-linear-to-br from-mint-top to-mint-hero ${className}`}
  >
    <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-surface text-brand-green shadow-card">
      <Icon name={icon} size={32} />
    </span>
  </span>
);
