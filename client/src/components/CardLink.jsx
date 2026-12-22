import { Link } from 'react-router-dom';
import { IconTile } from './IconTile.jsx';
import { cardClass } from './surfaces.js';

/** Makes a whole card one link. */
export const CardLink = ({ to, children }) => (
  <Link to={to} className="group block h-full rounded-card">
    {children}
  </Link>
);

/** A card that leads somewhere, with its icon, name and an optional line about it. */
export const IconLinkCard = ({ to, icon, tile, label, about }) => (
  <CardLink to={to}>
    <span className={`flex h-full items-center gap-3 p-3 ${cardClass}`}>
      <IconTile icon={icon} tile={tile} />
      <span className="min-w-0">
        <span className="block text-reading font-bold">{label}</span>
        {about && <span className="block text-small text-ink-muted">{about}</span>}
      </span>
    </span>
  </CardLink>
);
